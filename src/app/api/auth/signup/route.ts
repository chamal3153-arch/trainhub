import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { adminClient } from '@/lib/supabase/admin'

const Body = z.object({
  companyName: z.string().trim().min(2, 'Company name is too short').max(120),
  fullName: z.string().trim().min(2, 'Name is too short').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
})

function slugify(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'org'
  const suffix = Math.random().toString(36).slice(2, 7)
  return `${base}-${suffix}`
}

export async function POST(req: NextRequest) {
  let parsed
  try {
    parsed = Body.parse(await req.json())
  } catch (e: any) {
    const msg = e?.issues?.[0]?.message ?? 'Invalid input'
    return NextResponse.json({ error: msg }, { status: 400 })
  }
  const { companyName, fullName, email, password } = parsed

  const supabase = adminClient()

  // 1. Create the organization (service-role; RLS does not allow anon inserts).
  const { data: org, error: orgErr } = await supabase
    .from('organizations')
    .insert({ name: companyName, slug: slugify(companyName) })
    .select('id')
    .single()
  if (orgErr || !org) {
    return NextResponse.json({ error: 'Could not create organization' }, { status: 500 })
  }

  // 2. Create the first user as that org's admin. The handle_new_user trigger
  //    reads org_id + role from app_metadata (service-role only, so a public
  //    signup can't claim them) to build the profile.
  const { error: userErr } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: { role: 'admin', org_id: org.id },
  })

  if (userErr) {
    // Roll back the org so a failed signup leaves nothing behind.
    await supabase.from('organizations').delete().eq('id', org.id)
    const already = /already|exists|registered/i.test(userErr.message)
    return NextResponse.json(
      { error: already ? 'An account with this email already exists. Try signing in.' : 'Could not create your account' },
      { status: already ? 409 : 500 }
    )
  }

  // 3. (Billing) A Stripe customer is created lazily when the org first opens
  //    checkout, so signup works with or without Stripe keys configured.

  return NextResponse.json({ ok: true })
}
