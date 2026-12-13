import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, adminClient } from '@/lib/supabase/admin'
import { getStripe, billingConfigured, STRIPE_PRICE_ID } from '@/lib/stripe'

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
    .select('id, name, stripe_customer_id')
    .eq('id', caller.orgId)
    .single()
  if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 })

  // Create the Stripe customer for this org on first checkout.
  let customerId: string | null = org.stripe_customer_id
  if (!customerId) {
    const customer = await stripe.customers.create({
      name: org.name,
      metadata: { org_id: org.id },
    })
    customerId = customer.id
    await sb.from('organizations').update({ stripe_customer_id: customerId }).eq('id', org.id)
  }

  const origin = req.headers.get('x-forwarded-host')
    ? `https://${req.headers.get('x-forwarded-host')}`
    : new URL(req.url).origin

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: STRIPE_PRICE_ID, quantity: 1 }],
    client_reference_id: org.id,
    subscription_data: { metadata: { org_id: org.id } },
    allow_promotion_codes: true,
    success_url: `${origin}/billing?status=success`,
    cancel_url: `${origin}/billing?status=cancelled`,
  })

  return NextResponse.json({ url: session.url })
}
