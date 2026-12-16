import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-sm w-full text-center shadow-sm">
        <p className="text-4xl font-bold text-violet-600 mb-2">404</p>
        <h1 className="text-lg font-semibold text-slate-900 mb-2">Page not found</h1>
        <p className="text-sm text-slate-500 mb-6">The page you were looking for doesn&apos;t exist or has moved.</p>
        <Link href="/start" className="inline-block w-full bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold rounded-xl px-4 py-3">
          Go to my training
        </Link>
      </div>
    </div>
  )
}
