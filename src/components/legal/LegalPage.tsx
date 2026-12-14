import { APP_NAME } from '@/lib/brand'

export const LEGAL_UPDATED = '14 December 2026'
export const LEGAL_CONTACT = 'chamal.ckj@gmail.com'

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <article className="mx-auto max-w-2xl rounded-2xl bg-white p-6 sm:p-10 shadow-sm text-slate-700 leading-relaxed [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-slate-900 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mb-1">
        <a href="/login" className="text-sm font-semibold text-violet-600 hover:text-violet-800">{APP_NAME}</a>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">Last updated {LEGAL_UPDATED}</p>
        {children}
        <p className="mt-10 text-sm text-slate-500">
          <a href="/privacy" className="hover:text-violet-700">Privacy policy</a>
          {' · '}
          <a href="/terms" className="hover:text-violet-700">Terms of service</a>
        </p>
      </article>
    </div>
  )
}
