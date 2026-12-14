import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { hasAccess } from '@/lib/access'

// Pages reachable without an active subscription/trial.
const EXEMPT = ['/privacy', '/terms', '/login', '/signup', '/forgot-password', '/auth', '/billing', '/setup']

function isExempt(path: string): boolean {
  return EXEMPT.some(p => path === p || path.startsWith(p + '/'))
}

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value))
          res = NextResponse.next({ request: req })
          cookiesToSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options))
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const path = req.nextUrl.pathname

  // Not signed in, or on an exempt page: let page-level auth handle it.
  if (!user || isExempt(path)) return res

  // Enforce the billing gate. Fail OPEN on any query error so a transient
  // glitch never locks out a paying customer — RLS still protects the data.
  const { data: org } = await supabase
    .from('organizations')
    .select('subscription_status, trial_ends_at')
    .single()

  if (org && !hasAccess(org)) {
    const url = req.nextUrl.clone()
    url.pathname = '/billing'
    return NextResponse.redirect(url)
  }

  return res
}

export const config = {
  // Run on everything except API routes, Next internals and static files.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.).*)'],
}
