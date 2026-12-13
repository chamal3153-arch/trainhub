import { NextRequest, NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { adminClient } from '@/lib/supabase/admin'
import { getStripe, STRIPE_WEBHOOK_SECRET } from '@/lib/stripe'

export const dynamic = 'force-dynamic'

// Map Stripe's subscription.status onto the values the DB CHECK allows.
function mapStatus(s: string): string {
  switch (s) {
    case 'active':
    case 'trialing':
    case 'past_due':
    case 'canceled':
    case 'incomplete':
    case 'unpaid':
      return s
    case 'incomplete_expired':
    case 'paused':
    default:
      return 'canceled'
  }
}

async function updateOrgByCustomer(
  customerId: string,
  fields: Record<string, unknown>,
  orgIdHint?: string,
) {
  const sb = adminClient()
  if (orgIdHint) {
    await sb.from('organizations').update(fields).eq('id', orgIdHint)
    return
  }
  await sb.from('organizations').update(fields).eq('stripe_customer_id', customerId)
}

export async function POST(req: NextRequest) {
  const stripe = getStripe()
  if (!stripe || !STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Billing not configured' }, { status: 503 })
  }

  const sig = req.headers.get('stripe-signature')
  if (!sig) return NextResponse.json({ error: 'Missing signature' }, { status: 400 })

  const body = await req.text()
  let event: Stripe.Event
  try {
    // Async variant uses Web Crypto — required on the Cloudflare Workers runtime.
    event = await stripe.webhooks.constructEventAsync(body, sig, STRIPE_WEBHOOK_SECRET)
  } catch (e: any) {
    return NextResponse.json({ error: `Invalid signature: ${e?.message}` }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const s = event.data.object as Stripe.Checkout.Session
        const orgId = s.client_reference_id ?? (s.metadata?.org_id as string | undefined)
        const customerId = typeof s.customer === 'string' ? s.customer : s.customer?.id
        const subId = typeof s.subscription === 'string' ? s.subscription : s.subscription?.id
        let status = 'active'
        if (subId) {
          const sub = await stripe.subscriptions.retrieve(subId)
          status = mapStatus(sub.status)
        }
        await updateOrgByCustomer(customerId ?? '', {
          stripe_customer_id: customerId,
          stripe_subscription_id: subId,
          subscription_status: status,
        }, orgId)
        break
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription
        const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
        await updateOrgByCustomer(customerId, {
          stripe_subscription_id: sub.id,
          subscription_status: mapStatus(sub.status),
        }, sub.metadata?.org_id)
        break
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription
        const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
        await updateOrgByCustomer(customerId, {
          subscription_status: 'canceled',
        }, sub.metadata?.org_id)
        break
      }

      case 'invoice.payment_failed': {
        const inv = event.data.object as Stripe.Invoice
        const customerId = typeof inv.customer === 'string' ? inv.customer : inv.customer?.id
        if (customerId) {
          await updateOrgByCustomer(customerId, { subscription_status: 'past_due' })
        }
        break
      }
    }
  } catch (e: any) {
    // Return 500 so Stripe retries delivery.
    return NextResponse.json({ error: e?.message ?? 'handler error' }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
