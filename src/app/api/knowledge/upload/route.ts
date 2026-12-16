import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const maxDuration = 60

const TEXT_TYPES = ['txt', 'md', 'csv', 'json', 'sql', 'ts', 'tsx', 'js', 'jsx']
const MAX_BYTES = 10 * 1024 * 1024

// ── DOCX: a zip file whose text lives in word/document.xml ──────────────────
// Workers have no zip library, so read the zip's central directory by hand and
// inflate the one entry with the built-in DecompressionStream.

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function readZipEntry(buf: Uint8Array, wanted: string): Promise<Uint8Array | null> {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  // End of central directory record: signature 0x06054b50, within the last 64 KB
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) return null
  const count = view.getUint16(eocd + 10, true)
  let p = view.getUint32(eocd + 16, true)
  const dec = new TextDecoder()
  for (let n = 0; n < count && p + 46 <= buf.length; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) return null
    const method   = view.getUint16(p + 10, true)
    const compSize = view.getUint32(p + 20, true)
    const nameLen  = view.getUint16(p + 28, true)
    const extraLen = view.getUint16(p + 30, true)
    const cmtLen   = view.getUint16(p + 32, true)
    const local    = view.getUint32(p + 42, true)
    const name     = dec.decode(buf.subarray(p + 46, p + 46 + nameLen))
    if (name === wanted) {
      const lNameLen  = view.getUint16(local + 26, true)
      const lExtraLen = view.getUint16(local + 28, true)
      const start = local + 30 + lNameLen + lExtraLen
      const data  = buf.subarray(start, start + compSize)
      if (method === 0) return data
      if (method === 8) return inflateRaw(data)
      return null
    }
    p += 46 + nameLen + extraLen + cmtLen
  }
  return null
}

function docxXmlToText(xml: string): string {
  return xml
    .replace(/<w:tab\/>/g, '\t')
    .replace(/<w:br[^>]*\/>/g, '\n')
    .replace(/<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
}

async function docxToText(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const xml = await readZipEntry(bytes, 'word/document.xml')
  if (!xml) throw new Error('Could not read this Word file. Try saving it again as .docx, or paste the text instead.')
  return docxXmlToText(new TextDecoder().decode(xml))
}

// ── PDF: Claude reads the document and returns its text ─────────────────────

async function pdfToText(file: File): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) throw new Error('PDF reading isn\'t available yet. Save the PDF as a Word file (.docx) and upload that, or paste the text.')

  const bytes = new Uint8Array(await file.arrayBuffer())
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  const base64 = btoa(bin)

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: 16000,
      messages: [{
        role: 'user',
        content: [
          { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: base64 } },
          { type: 'text', text: 'Transcribe the full text of this document as plain text. Keep headings and lists on their own lines and describe tables row by row. Return only the document text, with no comments of your own.' },
        ],
      }],
    }),
  })
  if (!res.ok) {
    console.error('PDF extract error:', res.status, await res.text())
    throw new Error('Could not read this PDF. Try a smaller file, or paste the text instead.')
  }
  const data = await res.json()
  return (data.content ?? []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('')
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 })

    const formData = await req.formData()
    const file     = formData.get('file') as File | null

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    if (file.size > MAX_BYTES) return NextResponse.json({ error: 'File is larger than 10 MB' }, { status: 400 })

    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''

    let content: string
    if (TEXT_TYPES.includes(ext)) content = await file.text()
    else if (ext === 'docx')      content = await docxToText(file)
    else if (ext === 'pdf')       content = await pdfToText(file)
    else {
      return NextResponse.json({
        error: 'Unsupported file type. Upload .txt, .md, .csv, .docx or .pdf, or paste the text.',
      }, { status: 400 })
    }

    if (!content.trim()) {
      return NextResponse.json({ error: 'File is empty or unreadable' }, { status: 400 })
    }

    // RLS limits this insert to admins of the caller's own organization.
    const { error } = await supabase.from('knowledge_files').insert({
      name:       file.name,
      content:    content.trim(),
      file_type:  ext,
      size_bytes: file.size,
      char_count: content.trim().length,
    })

    if (error) throw error

    return NextResponse.json({ ok: true, chars: content.trim().length })
  } catch (err: any) {
    console.error('Knowledge upload error:', err)
    return NextResponse.json({ error: err.message ?? 'Upload failed' }, { status: 500 })
  }
}
