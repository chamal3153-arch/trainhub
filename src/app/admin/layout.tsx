// Auth-gated layout — must always be dynamic
export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminSidebar } from '@/components/shared/AdminSidebar'
import { AdminTopBar } from '@/components/shared/AdminTopBar'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Admin pages are for admins only. Data is also protected by RLS and the
  // admin API checks, but learners should never see the admin portal.
  if (!user) redirect('/login')

  let userName  = ''
  let userEmail = ''

  {
    // Profile fetch is now the only DB call needed — no sequential await
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, email, role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') redirect('/dashboard')

    userName  = profile?.full_name ?? ''
    userEmail = profile?.email ?? user.email ?? ''
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <AdminSidebar userName={userName} userEmail={userEmail} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AdminTopBar userName={userName} userEmail={userEmail} />
        <main className="flex-1 overflow-auto min-w-0">{children}</main>
      </div>
    </div>
  )
}
