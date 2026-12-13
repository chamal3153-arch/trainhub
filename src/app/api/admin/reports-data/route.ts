import { NextRequest, NextResponse } from 'next/server'
import { getLearnerReports } from '@/lib/reports'
import { requireAdmin } from '@/lib/supabase/admin'

// Must never be statically cached — this route exists specifically to serve
// data fresher than whatever the Reports page rendered on last load.
export const dynamic = 'force-dynamic'
export const revalidate = 0

// Always-fresh learner data for PDF export — never cache. This exists
// specifically so a "Download PDF" click reflects what's true right now,
// not a snapshot from whenever the Reports page happened to load.
export async function GET(req: NextRequest) {
  try {
    const token = req.headers.get('Authorization')?.split(' ')[1]
    const caller = await requireAdmin(token)
    if (!caller) return NextResponse.json({ error: 'Admin access required' }, { status: 403 })

    const learners = await getLearnerReports(caller.orgId)
    return NextResponse.json({ learners }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? String(e) }, { status: 500 })
  }
}
