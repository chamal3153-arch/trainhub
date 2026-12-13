import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, userInOrg, SB_URL, SVC } from '@/lib/supabase/admin'

export async function DELETE(req: NextRequest) {
  try {
    const token = req.headers.get('Authorization')?.split(' ')[1]
    const caller = await requireAdmin(token)
    if (!caller) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { userId } = await req.json()
    if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })
    if (userId === caller.userId) {
      return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 })
    }

    // Target must be in the caller's organization.
    if (!(await userInOrg(userId, caller.orgId))) {
      return NextResponse.json({ error: 'User not found in your organization' }, { status: 404 })
    }

    // Delete profile first (scoped by org), then the auth user.
    await fetch(`${SB_URL}/rest/v1/profiles?id=eq.${userId}&org_id=eq.${caller.orgId}`, {
      method: 'DELETE',
      headers: { 'apikey': SVC, 'Authorization': `Bearer ${SVC}` },
    })

    const res = await fetch(`${SB_URL}/auth/v1/admin/users/${userId}`, {
      method: 'DELETE',
      headers: { 'apikey': SVC, 'Authorization': `Bearer ${SVC}` },
    })
    if (!res.ok) return NextResponse.json({ error: await res.text() }, { status: 500 })

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? String(e) }, { status: 500 })
  }
}
