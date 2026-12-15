import { NextRequest, NextResponse } from 'next/server'
import { getCaller, SB_URL, SVC } from '@/lib/supabase/admin'
import { enforceAiRateLimit } from '@/lib/ai-rate-limit'

// One route for AI quiz generation, used by the learner quiz modal and the
// admin quiz bank. Anyone in the org gets the cached quiz (or a new one if the
// topic has none yet); only admins can force a fresh set of questions.

const QUESTION_COUNT = 5
const PASSING_SCORE  = 80

// Plain text from TipTap JSON content
function extractText(node: any): string {
  if (!node) return ''
  if (typeof node === 'string') return node
  if (node.text) return node.text as string
  if (Array.isArray(node)) return node.map(extractText).join(' ')
  if (node.content) return extractText(node.content)
  return ''
}

const VARIATION_STYLES = [
  'Focus on practical application: ask how concepts are used in real work situations.',
  'Focus on definitions and key terms: test that learners know the precise meaning of each concept.',
  'Focus on cause and effect: ask why things happen or what the consequences of actions are.',
  'Focus on comparisons and distinctions: ask learners to tell similar concepts apart.',
  'Focus on process and sequence: ask about steps, order of operations and procedures.',
]

function buildPrompt(title: string, content: string, style: string) {
  return `You are generating a knowledge-check quiz for a training platform.

Read the training content below and create exactly ${QUESTION_COUNT} multiple-choice questions. Return ONLY valid JSON, with no markdown fences and no other text.

Required JSON format:
{
  "questions": [
    {
      "question_text": "Write the question here",
      "explanation": "One or two sentences explaining the correct answer",
      "correct_index": 0,
      "options": ["Option A", "Option B", "Option C", "Option D"]
    }
  ]
}

Requirements:
- Exactly ${QUESTION_COUNT} questions
- Exactly 4 options each
- correct_index is 0, 1, 2, or 3
- Questions should test real comprehension, not just surface recall
- Explanations should be helpful and educational
- Keep all text concise and professional
- Question style for this generation: ${style}

Training content for: "${title}"
---
${content.slice(0, 4500)}
---`
}

function isValidQuestion(q: any) {
  return q && typeof q.question_text === 'string'
    && Array.isArray(q.options) && q.options.length === 4
    && Number.isInteger(q.correct_index) && q.correct_index >= 0 && q.correct_index <= 3
}

export async function POST(req: NextRequest) {
  try {
    const token  = req.headers.get('Authorization')?.split(' ')[1]
    const caller = await getCaller(token)
    if (!caller) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body    = await req.json().catch(() => ({}))
    const topicId = typeof body?.topicId === 'string' ? body.topicId : ''
    const force   = body?.force === true
    if (!topicId) return NextResponse.json({ error: 'topicId required' }, { status: 400 })
    if (force && caller.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required to regenerate a quiz' }, { status: 403 })
    }

    // Scoped to the caller's org, so a topicId from another tenant is "not found"
    const topicRes = await fetch(
      `${SB_URL}/rest/v1/topics?id=eq.${encodeURIComponent(topicId)}&org_id=eq.${caller.orgId}&select=id,title,ai_quiz,steps(id,title,content,order_index)&limit=1`,
      { headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } }
    )
    const topics = await topicRes.json()
    const topic  = Array.isArray(topics) ? topics[0] : null
    if (!topic) return NextResponse.json({ error: 'Topic not found' }, { status: 404 })

    if (!force && topic.ai_quiz?.questions?.length > 0) {
      return NextResponse.json({ quiz: topic.ai_quiz, cached: true })
    }

    const steps: any[] = (topic.steps ?? []).sort((a: any, b: any) => a.order_index - b.order_index)
    const contentText = steps
      .map((s: any) => {
        const bodyText = extractText(s.content)
          .replace(/https?:\/\/\S+/g, '')
          .replace(/\s+/g, ' ')
          .trim()
        return bodyText ? `### ${s.title}\n${bodyText}` : `### ${s.title}`
      })
      .join('\n\n')
      .trim()

    if (!contentText) {
      return NextResponse.json({ error: 'This unit has no content to build questions from yet' }, { status: 400 })
    }

    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) return NextResponse.json({ error: 'AI is not configured. Add ANTHROPIC_API_KEY on the server.' }, { status: 503 })

    // Per-user hourly cap — only counted when we actually call the model (a
    // cached quiz returned above never reaches here).
    const rate = await enforceAiRateLimit(caller.userId, 'quiz', caller.orgId)
    if (!rate.ok) {
      return NextResponse.json(
        { error: `You've reached the limit of ${rate.limit} quiz generations per hour. Please try again later.` },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } },
      )
    }

    const style = VARIATION_STYLES[Math.floor(Math.random() * VARIATION_STYLES.length)]

    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5',
        max_tokens: 2048,
        messages: [{ role: 'user', content: buildPrompt(topic.title, contentText, style) }],
      }),
    })

    if (!claudeRes.ok) {
      console.error('Quiz generation AI error:', claudeRes.status, (await claudeRes.text()).slice(0, 300))
      return NextResponse.json({ error: `AI error: ${claudeRes.status}` }, { status: 502 })
    }

    const claudeData   = await claudeRes.json()
    const responseText = (claudeData.content ?? []).find((b: any) => b.type === 'text')?.text ?? ''
    const jsonStr      = responseText.match(/\{[\s\S]*\}/)?.[0]
    if (!jsonStr) return NextResponse.json({ error: 'AI returned a non-JSON response' }, { status: 500 })

    let generated: any
    try { generated = JSON.parse(jsonStr) } catch {
      return NextResponse.json({ error: 'Failed to read the AI response' }, { status: 500 })
    }

    const questions = Array.isArray(generated?.questions) ? generated.questions.filter(isValidQuestion) : []
    if (questions.length === 0) return NextResponse.json({ error: 'AI returned no usable questions' }, { status: 500 })

    const quiz = {
      generated_at:  new Date().toISOString(),
      passing_score: PASSING_SCORE,
      questions:     questions.slice(0, QUESTION_COUNT),
    }

    await fetch(`${SB_URL}/rest/v1/topics?id=eq.${encodeURIComponent(topicId)}&org_id=eq.${caller.orgId}`, {
      method: 'PATCH',
      headers: { apikey: SVC, Authorization: `Bearer ${SVC}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ai_quiz: quiz }),
    })

    return NextResponse.json({ quiz, cached: false })
  } catch (e: any) {
    console.error('Quiz generation exception:', e?.message ?? e)
    return NextResponse.json({ error: 'Something went wrong while making the quiz' }, { status: 500 })
  }
}
