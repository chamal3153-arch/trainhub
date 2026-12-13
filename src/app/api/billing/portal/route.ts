import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, adminClient } from '@/lib/supabase/admin'
import { getStripe, billingConfigured } from '@/lib/stripe'

export async function POST(req: NextRequest) {
  const token = req.headers.get('Authorization')?.split(' ')[1]
  const caller = await requireAdmin(token)
  if (!caller) return NextResponse.json({ error: 'Admin access required' }, { status: 403 })

  const stripe = getStripe()
  if (!stripe || !billingConfigured()) {
    return NextResponse.json({ error: 'Billing is not configured yet.' }, { status: 503 })
  }

  const sb = adminClient()
  const { data: org } = await sb
    .from('organizations')
    .select('stripe_customer_id')
    .eq('id', caller.orgId)
    .single()
  if (!org?.stripe_customer_id) {
    return NextResponse.json({ error: 'No billing account yet — subscribe first.' }, { status: 400 })
  }

  const origin = req.headers.get('x-forwarded-host')
    ? `https://${req.headers.get('x-forwarded-host')}`
    : new URL(req.url).origin

  const session = await stripe.billingPortal.sessions.create({
    customer: org.stripe_customer_id,
    return_url: `${origin}/billing`,
  })

  return NextResponse.json({ url: session.url })
}
