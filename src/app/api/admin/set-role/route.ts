import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, userInOrg, SB_URL, SVC } from '@/lib/supabase/admin'

export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('Authorization')?.split(' ')[1]
    const caller = await requireAdmin(token)
    if (!caller) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { userId, role } = await req.json()
    if (!userId || !['admin', 'user'].includes(role)) {
      return NextResponse.json({ error: 'userId and role (admin|user) required' }, { status: 400 })
    }

    // Target must be in the caller's organization.
    if (!(await userInOrg(userId, caller.orgId))) {
      return NextResponse.json({ error: 'User not found in your organization' }, { status: 404 })
    }

    // Scope the write by org_id too (defense in depth against RLS-bypass).
    const res = await fetch(`${SB_URL}/rest/v1/profiles?id=eq.${userId}&org_id=eq.${caller.orgId}`, {
      method: 'PATCH',
      headers: {
        'apikey': SVC, 'Authorization': `Bearer ${SVC}`,
        'Content-Type': 'application/json', 'Prefer': 'return=representation',
      },
      body: JSON.stringify({ role }),
    })
    if (!res.ok) return NextResponse.json({ error: await res.text() }, { status: 500 })

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? String(e) }, { status: 500 })
  }
}
