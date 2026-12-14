import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

// Where the home-screen app opens: straight to the right portal when signed in,
// otherwise to the login page.
export const dynamic = 'force-dynamic'

export default async function Start() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  redirect(profile?.role === 'admin' ? '/admin' : '/dashboard')
}
