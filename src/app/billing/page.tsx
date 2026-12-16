import { redirect } from 'next/navigation'
import Link from 'next/link'
import { GraduationCap, CheckCircle2, Clock, AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { hasAccess, trialActive, trialDaysLeft, type OrgBilling } from '@/lib/access'
import { billingConfigured, PLAN_PRICE_LABEL } from '@/lib/stripe'
import { APP_NAME } from '@/lib/brand'
import BillingActions from './BillingActions'

export const dynamic = 'force-dynamic'

const FEATURES = [
  'Unlimited courses, modules & lessons',
  'Quizzes with pass/fail grading',
  'Team progress tracking & reports',
  'AI assistant with your knowledge base',
  'Unlimited team members',
]

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const sp = await searchParams
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: orgRow }] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single(),
    supabase.from('organizations').select('name, subscription_status, trial_ends_at, stripe_customer_id').single(),
  ])

  const isAdmin = profile?.role === 'admin'
  const org = orgRow as (OrgBilling & { name: string; stripe_customer_id: string | null }) | null
  const access = hasAccess(org) || !billingConfigured()
  const onTrial = org ? trialActive(org) : false
  const daysLeft = trialDaysLeft(org)
  const subscribed = org?.subscription_status === 'active'

  // Status banner content
  let banner: { icon: React.ReactNode; title: string; sub: string; cls: string }
  if (subscribed) {
    banner = {
      icon: <CheckCircle2 className="w-5 h-5" />,
      title: 'Your subscription is active',
      sub: 'Thanks for being a subscriber. Manage your plan or payment method anytime.',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-100',
    }
  } else if (!billingConfigured()) {
    banner = {
      icon: <CheckCircle2 className="w-5 h-5" />,
      title: 'You have full access',
      sub: 'Online payment is not switched on yet, so your team can keep using everything for now.',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-100',
    }
  } else if (onTrial) {
    banner = {
      icon: <Clock className="w-5 h-5" />,
      title: `${daysLeft} day${daysLeft === 1 ? '' : 's'} left in your free trial`,
      sub: 'Subscribe now to keep access when your trial ends.',
      cls: 'bg-violet-50 text-violet-800 border-violet-100',
    }
  } else {
    banner = {
      icon: <AlertTriangle className="w-5 h-5" />,
      title: 'Your access has ended',
      sub: isAdmin ? 'Subscribe to restore access for your whole team.' : 'Please ask your administrator to renew the subscription.',
      cls: 'bg-amber-50 text-amber-800 border-amber-100',
    }
  }

  const justSubscribed = sp?.status === 'success'

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top bar */}
      <div className="h-14 bg-white border-b border-slate-100 flex items-center px-6">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-violet-700 flex items-center justify-center">
            <GraduationCap className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-slate-900">{APP_NAME}</span>
        </div>
        {access && (
          <Link href={isAdmin ? '/admin' : '/dashboard'} className="ml-auto text-sm font-medium text-violet-600 hover:text-violet-800">
            ← Back to app
          </Link>
        )}
      </div>

      <div className="max-w-xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Billing</h1>
        <p className="text-slate-500 text-sm mt-1">
          {org?.name ? <>Plan for <span className="font-medium text-slate-700">{org.name}</span></> : 'Your subscription'}
        </p>

        {justSubscribed && (
          <div className="mt-5 flex items-start gap-2.5 text-sm bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl px-4 py-3">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Payment received — your subscription is being activated. This page updates within a few seconds.</span>
          </div>
        )}

        {/* Status banner */}
        <div className={`mt-5 flex items-start gap-3 text-sm border rounded-xl px-4 py-3.5 ${banner.cls}`}>
          <span className="shrink-0 mt-0.5">{banner.icon}</span>
          <div>
            <p className="font-semibold">{banner.title}</p>
            <p className="opacity-80 mt-0.5">{banner.sub}</p>
          </div>
        </div>

        {/* Plan card */}
        <div className="mt-6 bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Standard plan</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">{PLAN_PRICE_LABEL}</p>
            </div>
          </div>

          <ul className="mt-5 space-y-2.5">
            {FEATURES.map(f => (
              <li key={f} className="flex items-center gap-2.5 text-sm text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                {f}
              </li>
            ))}
          </ul>

          <div className="mt-6 pt-6 border-t border-slate-100">
            {isAdmin ? (
              <BillingActions canManage={Boolean(org?.stripe_customer_id)} configured={billingConfigured()} />
            ) : (
              <p className="text-sm text-slate-500">
                Only an administrator can manage billing for your organization.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
