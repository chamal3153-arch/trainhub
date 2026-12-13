'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Loader2 } from 'lucide-react'

type Props = {
  canManage: boolean       // org already has a Stripe customer
  configured: boolean      // billing env is set up
}

export default function BillingActions({ canManage, configured }: Props) {
  const [loading, setLoading] = useState<'checkout' | 'portal' | null>(null)
  const [error, setError] = useState('')

  async function go(path: '/api/billing/checkout' | '/api/billing/portal', which: 'checkout' | 'portal') {
    setLoading(which)
    setError('')
    try {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch(path, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session?.access_token ?? ''}` },
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.url) {
        setError(data?.error ?? 'Something went wrong. Please try again.')
        setLoading(null)
        return
      }
      window.location.href = data.url
    } catch {
      setError('Network error. Please try again.')
      setLoading(null)
    }
  }

  if (!configured) {
    return (
      <p className="text-sm text-slate-500">
        Billing isn&rsquo;t connected yet. Once Stripe keys are configured, the subscribe button appears here.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      <button
        onClick={() => go('/api/billing/checkout', 'checkout')}
        disabled={loading !== null}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-violet-700 hover:bg-violet-800 active:bg-violet-900 text-white text-sm font-semibold transition-all shadow-sm shadow-violet-300 disabled:opacity-70"
      >
        {loading === 'checkout' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        Subscribe
      </button>

      {canManage && (
        <button
          onClick={() => go('/api/billing/portal', 'portal')}
          disabled={loading !== null}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-all disabled:opacity-70 sm:ml-3"
        >
          {loading === 'portal' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          Manage billing
        </button>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}
