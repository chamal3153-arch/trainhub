export const maxDuration = 30

import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { APP_NAME } from '@/lib/brand'
import { enforceAiRateLimit } from '@/lib/ai-rate-limit'

const BASE_PROMPT = `You are a helpful, friendly AI assistant built into ${APP_NAME}, a training platform for teams. Your role is to help team members quickly find information, understand their training materials, and get answers about their responsibilities and company policies.

Key facts about this platform:
- Team members are assigned training modules by their administrator and can track their completion progress
- Each organization provides its own training content, documents and policies through the admin portal
- Always ground your answers in that organization's own knowledge base rather than assuming any particular industry or toolset

When answering any question, follow these steps in order:
1. **Read the knowledge base documents first** — before forming any answer, scan every document in the Company Knowledge Base section below for relevant information
2. **Base your answer on those documents** — if the documents contain relevant content, quote or summarise directly from them and cite the document name (e.g. "According to [Document Name]...")
3. **Only go beyond the documents** if the question is not covered at all — in that case, use your general knowledge and note that the answer is not in the uploaded documents
4. If a question is about policies, procedures, or workflows and the documents don't cover it, tell the user which document would be the right place to look, or suggest they ask their team lead or administrator

General guidelines:
- Be concise and direct — one to three short paragraphs at most
- Use a warm, professional tone — you're a knowledgeable colleague, not a formal helpdesk
- Never fabricate policies or procedures — only state what is in the documents or is general knowledge`

const MAX_FILE_CHARS = 2_000  // keep context small so Netlify gateway doesn't timeout
const MAX_HISTORY_MESSAGES = 6
const MAX_KB_FILES = 2        // top 2 most relevant files only

// Score a KB file against the user's query using word overlap
function scoreFile(query: string, name: string, content: string): number {
  const words = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2) // ignore short stop words

  const haystack = (name + ' ' + content).toLowerCase()
  return words.reduce((score, word) => {
    // name matches count more than body matches
    if (name.toLowerCase().includes(word)) return score + 3
    if (haystack.includes(word)) return score + 1
    return score
  }, 0)
}

function selectRelevantFiles(
  files: { name: string; content: string }[],
  query: string,
): { name: string; content: string }[] {
  const scored = files
    .map(f => ({ f, score: scoreFile(query, f.name, f.content) }))
    .sort((a, b) => b.score - a.score)

  // Always include files that scored > 0; fall back to top MAX_KB_FILES if nothing matched
  const matched = scored.filter(x => x.score > 0).slice(0, MAX_KB_FILES)
  return (matched.length > 0 ? matched : scored.slice(0, MAX_KB_FILES)).map(x => x.f)
}

export async function POST(req: NextRequest) {
  const { messages, userContext } = await req.json()

  // Authenticate the caller. The session (anon-key) client is RLS-scoped, so
  // the knowledge base it reads below is automatically limited to the user's
  // own organization — no cross-tenant context can leak into the AI prompt.
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return new Response(
      JSON.stringify({ error: 'Not authenticated.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    )
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response(
      JSON.stringify({ error: 'AI assistant is not configured. Please add ANTHROPIC_API_KEY to your environment.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // Per-user hourly cap (protects the AI bill from abuse / runaway loops).
  const rate = await enforceAiRateLimit(user.id, 'chat')
  if (!rate.ok) {
    return new Response(
      JSON.stringify({ error: `You've reached the limit of ${rate.limit} AI messages per hour. Please try again later.` }),
      { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': String(rate.retryAfter) } }
    )
  }

  // Fetch knowledge base files — 5s timeout so it never blocks the AI response.
  // RLS scopes this to the caller's organization automatically.
  let knowledgeSection = ''
  try {
    const kbPromise = supabase
      .from('knowledge_files')
      .select('name, content')
      .order('created_at', { ascending: true })
    const timeout  = new Promise<null>(r => setTimeout(() => r(null), 5000))
    const result   = await Promise.race([kbPromise, timeout])
    const { data: kbFiles, error } = (result as any) ?? { data: null, error: null }

    if (error) console.error('Knowledge base fetch error:', error.message)

    if (kbFiles?.length) {
      // Extract the latest user query for word matching
      const lastUserMsg = [...(Array.isArray(messages) ? messages : [])].reverse().find((m: any) => m.role === 'user')?.content ?? ''
      const relevant = selectRelevantFiles(kbFiles, lastUserMsg)

      console.log(`KB: ${kbFiles.length} total files, ${relevant.length} matched for query: "${lastUserMsg.slice(0, 60)}"`)

      knowledgeSection = '\n\n---\n## Company Knowledge Base\nThe following documents are relevant to this question. Use them to answer accurately:\n\n'
      for (const f of relevant) {
        const content = f.content.length > MAX_FILE_CHARS
          ? f.content.slice(0, MAX_FILE_CHARS) + '\n[...truncated]'
          : f.content
        knowledgeSection += `### ${f.name}\n${content}\n\n`
      }
      knowledgeSection += '---'
    }
  } catch (e: any) {
    console.error('Knowledge base error:', e.message)
  }

  // Build final system prompt
  const fullSystem = BASE_PROMPT
    + (knowledgeSection || '')
    + (userContext ? `\n\nContext about the current user: ${userContext}` : '')

  // Trim history to last N messages
  // Claude needs the conversation to start with a user turn and to have no empty turns
  const trimmedMessages = (Array.isArray(messages) ? messages : [])
    .filter((m: any) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m: any) => ({ role: m.role, content: String(m.content).slice(0, 8000) }))
    .slice(-MAX_HISTORY_MESSAGES)
  while (trimmedMessages.length && trimmedMessages[0].role !== 'user') trimmedMessages.shift()
  if (!trimmedMessages.length) {
    return new Response(JSON.stringify({ error: 'No message to answer.' }), { status: 400, headers: { 'Content-Type': 'application/json' } })
  }

  // Raw fetch to Anthropic API — avoids SDK bundling issues on Netlify
  const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: 1024,
      system: fullSystem,
      messages: trimmedMessages,
    }),
  })

  if (!anthropicRes.ok) {
    const err = await anthropicRes.text()
    console.error('Anthropic error:', anthropicRes.status, err)
    return new Response(
      JSON.stringify({ error: `AI error: ${anthropicRes.status}` }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const data = await anthropicRes.json()
  const text = (data.content ?? [])
    .filter((b: any) => b.type === 'text')
    .map((b: any) => b.text)
    .join('')

  return new Response(text, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
