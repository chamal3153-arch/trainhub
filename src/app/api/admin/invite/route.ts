import { NextRequest, NextResponse } from 'next/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { resend, FROM } from '@/lib/resend'
import { inviteEmail, welcomeEmail } from '@/lib/emails'
import { newInviteCode } from '@/lib/invite'
import { APP_NAME } from '@/lib/brand'

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON   = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const SVC    = process.env.SUPABASE_SERVICE_ROLE_KEY!

function adminClient() {
  return createSupabaseClient(SB_URL, SVC, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

async function verifyAdmin(token: string): Promise<{ id: string; orgId: string } | null> {
  const r1 = await fetch(`${SB_URL}/auth/v1/user`, {
    headers: { 'apikey': ANON, 'Authorization': `Bearer ${token}` },
  })
  if (!r1.ok) return null
  const user = await r1.json()
  if (!user?.id) return null

  const r2 = await fetch(`${SB_URL}/rest/v1/profiles?select=role,org_id&id=eq.${user.id}&limit=1`, {
    headers: { 'apikey': SVC, 'Authorization': `Bearer ${SVC}` },
  })
  if (!r2.ok) return null
  const profiles = await r2.json()
  const row = profiles?.[0]
  return row?.role === 'admin' && row?.org_id ? { id: user.id, orgId: row.org_id } : null
}

async function findUserByEmail(email: string): Promise<string | null> {
  const supabase = adminClient()
  let page = 1
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 })
    if (error || !data?.users?.length) break
    const match = data.users.find((u: any) => u.email?.toLowerCase() === email.toLowerCase())
    if (match) return match.id
    if (data.users.length < 1000) break
    page++
  }
  return null
}

export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('Authorization')?.split(' ')[1]
    if (!token) return NextResponse.json({ error: 'No auth token' }, { status: 401 })

    const caller = await verifyAdmin(token)
    if (!caller) return NextResponse.json({ error: 'Unauthorized — not admin' }, { status: 401 })
    const callerId = caller.id
    const orgId = caller.orgId

    const body = await req.json()
    const email: string = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const fullName: string | undefined = typeof body?.fullName === 'string' && body.fullName.trim() ? body.fullName.trim() : undefined
    const role = body?.role ?? 'user'
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 })
    if (role !== 'admin' && role !== 'user') return NextResponse.json({ error: 'Invalid role' }, { status: 400 })

    const origin = req.headers.get('x-forwarded-host')
      ? `https://${req.headers.get('x-forwarded-host')}`
      : new URL(req.url).origin

    const supabase = adminClient()

    // Generate a PKCE-compatible invite link (no email sent by Supabase)
    const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
      type: 'invite',
      email,
      options: {
        // role + org_id are set on the profile below with the service role;
        // user_metadata is user-editable, so the signup trigger ignores it.
        data: { full_name: fullName },
        redirectTo: `${origin}/auth/accept`,
      },
    })

    if (linkError || !linkData) {
      return NextResponse.json({ error: linkError?.message ?? 'Failed to generate link' }, { status: 400 })
    }

    const userId: string = (linkData as any).user?.id
    if (!userId) return NextResponse.json({ error: 'Could not determine user id' }, { status: 500 })

    // Someone with a pending invite to ANOTHER organization must not be pulled
    // into this one: the profile upsert below would overwrite their org_id.
    const profRes = await fetch(
      `${SB_URL}/rest/v1/profiles?select=org_id&or=(id.eq.${userId},email.eq.${encodeURIComponent(`"${email}"`)})`,
      { headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } }
    )
    const existingProfiles: any[] = profRes.ok ? await profRes.json() : []
    if (existingProfiles.some(p => p?.org_id && p.org_id !== orgId)) {
      return NextResponse.json(
        { error: 'This email already belongs to another organization on this platform.' },
        { status: 409 }
      )
    }

    // The link we share is a short, permanent code (/i/<code>). The Supabase
    // token generated above expires in 24h, so it is not shared — a fresh one
    // is minted each time the short link is opened. Re-inviting the same
    // person keeps their existing code, so an earlier link keeps working.
    const { data: existing } = await supabase.auth.admin.getUserById(userId)
    const inviteCode: string = (existing?.user?.app_metadata as any)?.invite_code ?? newInviteCode()
    const inviteUrl = `${origin}/i/${inviteCode}`

    // Upsert profile so the user is recognised on first sign-in
    await fetch(`${SB_URL}/rest/v1/profiles`, {
      method: 'POST',
      headers: {
        'apikey': SVC,
        'Authorization': `Bearer ${SVC}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify({ id: userId, email, full_name: fullName ?? email.split('@')[0], role, org_id: orgId }),
    })

    // Flag so the callback shows the welcome/setup page on first sign-in
    await fetch(`${SB_URL}/auth/v1/admin/users/${userId}`, {
      method: 'PUT',
      headers: { 'apikey': SVC, 'Authorization': `Bearer ${SVC}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ app_metadata: { onboarding_pending: true, invite_code: inviteCode } }),
    })

    // Send invite email via Resend
    if (resend) {
      const callerProfile = await fetch(
        `${SB_URL}/rest/v1/profiles?select=full_name&id=eq.${callerId}&limit=1`,
        { headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } }
      ).then(r => r.json())
      const invitedByName: string = callerProfile?.[0]?.full_name ?? 'Your admin'

      await resend.emails.send({
        from: FROM,
        to: email,
        subject: `You've been invited to ${APP_NAME}`,
        html: inviteEmail({ fullName: fullName ?? email.split('@')[0], inviteUrl, invitedByName }),
      })
    }

    return NextResponse.json({ ok: true, inviteUrl })
  } catch (e: any) {
    return NextResponse.json({ error: `Exception: ${e?.message ?? String(e)}` }, { status: 500 })
  }
}
