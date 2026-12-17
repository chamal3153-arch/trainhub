export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { FileText, FolderOpen } from 'lucide-react'
import GeneralSopsClient from './GeneralSopsClient'

export default async function GeneralSopsPage() {
  const supabase = await createClient()

  // Find the General SOPs subject
  const { data: subject } = await supabase
    .from('subjects')
    .select('id, title')
    .eq('title', 'General SOPs')
    .single()

  if (!subject) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-32 text-center">
        <FileText className="w-12 h-12 text-slate-200 mb-4" />
        <p className="text-slate-500 font-semibold">No SOPs yet</p>
        <p className="text-slate-400 text-sm mt-1 max-w-sm">
          SOPs live in a module called &ldquo;General SOPs&rdquo;. Each topic you add to it shows here, and your team sees them under SOPs.
        </p>
        <Link href="/admin/subjects/new?title=General%20SOPs"
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors">
          Create the SOPs module
        </Link>
      </div>
    )
  }

  // Load all topics + steps for this subject
  const { data: topics } = await supabase
    .from('topics')
    .select('id, title, order_index, steps(id, title, order_index, content)')
    .eq('subject_id', subject.id)
    .order('order_index')

  const sortedTopics = (topics ?? []).map(t => ({
    ...t,
    steps: (t.steps as any[]).sort((a, b) => a.order_index - b.order_index),
  }))

  return <GeneralSopsClient topics={sortedTopics} />
}
