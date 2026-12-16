/**
 * One place that talks to the AI model, so the rest of the app doesn't care
 * which provider is behind it.
 *
 * - DEEPSEEK_API_KEY set   → DeepSeek (OpenAI-compatible chat completions)
 * - else ANTHROPIC_API_KEY → Claude (kept so an existing setup keeps working)
 * - neither                → aiConfigured() is false and callers fall back
 *
 * Optional: DEEPSEEK_MODEL overrides the DeepSeek model (default deepseek-flash).
 */

export type AiMessage = { role: 'user' | 'assistant'; content: string }

export class AiNotConfiguredError extends Error {
  constructor() { super('AI is not configured') }
}

export class AiProviderError extends Error {
  status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}

export function aiProvider(): 'deepseek' | 'anthropic' | null {
  if (process.env.DEEPSEEK_API_KEY) return 'deepseek'
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic'
  return null
}

export function aiConfigured(): boolean {
  return aiProvider() !== null
}

export async function aiComplete(opts: {
  system?: string
  messages: AiMessage[]
  maxTokens: number
  json?: boolean
}): Promise<string> {
  const provider = aiProvider()
  if (!provider) throw new AiNotConfiguredError()

  if (provider === 'deepseek') {
    const messages = [
      ...(opts.system ? [{ role: 'system', content: opts.system }] : []),
      ...opts.messages,
    ]
    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
        messages,
        max_tokens: opts.maxTokens,
        // Quick answers: no long thinking step before replying
        thinking: { type: 'disabled' },
        ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
        stream: false,
      }),
    })
    if (!res.ok) {
      console.error('DeepSeek error:', res.status, (await res.text()).slice(0, 300))
      throw new AiProviderError(res.status, `AI error: ${res.status}`)
    }
    const data = await res.json()
    return String(data?.choices?.[0]?.message?.content ?? '')
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: opts.maxTokens,
      ...(opts.system ? { system: opts.system } : {}),
      messages: opts.messages,
    }),
  })
  if (!res.ok) {
    console.error('Anthropic error:', res.status, (await res.text()).slice(0, 300))
    throw new AiProviderError(res.status, `AI error: ${res.status}`)
  }
  const data = await res.json()
  return (data.content ?? []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('')
}
