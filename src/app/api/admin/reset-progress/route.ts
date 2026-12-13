import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, SB_URL, SVC } from '@/lib/supabase/admin'

export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('Authorization')?.split(' ')[1]
    const caller = await requireAdmin(token)
    if (!caller) return NextResponse.json({ error: 'Admin access required' }, { status: 403 })

    const { userId } = await req.json()
    if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })

    const svcHeaders = { 'apikey': SVC, 'Authorization': `Bearer ${SVC}`, 'Content-Type': 'application/json' }
    const org = `org_id=eq.${caller.orgId}`

    // org_id filter scopes the delete to the caller's tenant — a userId from
    // another org simply matches no rows.
    const [stepRes, quizRes] = await Promise.all([
      fetch(`${SB_URL}/rest/v1/step_progress?user_id=eq.${userId}&${org}`, { method: 'DELETE', headers: svcHeaders }),
      fetch(`${SB_URL}/rest/v1/topic_quiz_completions?user_id=eq.${userId}&${org}`, { method: 'DELETE', headers: svcHeaders }),
    ])

    if (!stepRes.ok || !quizRes.ok) {
      return NextResponse.json({ error: 'Failed to reset one or more progress tables' }, { status: 502 })
    }

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: `Exception: ${e?.message ?? String(e)}` }, { status: 500 })
  }
}
