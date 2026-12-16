import Link from 'next/link'
import {
  GraduationCap, BookOpen, ClipboardCheck, Sparkles, Palette,
  Users, BarChart3, ArrowRight, Check,
} from 'lucide-react'
import { APP_NAME, APP_TAGLINE } from '@/lib/brand'

export const metadata = {
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description: `${APP_NAME} is a training and onboarding platform that lets your company build courses, assign them to your team, and track completion — with your own branding.`,
}

const PRICE = process.env.NEXT_PUBLIC_PLAN_PRICE_LABEL ?? '$29.99 / month'

const FEATURES = [
  { icon: BookOpen,       title: 'Build your own courses',   body: 'Create subjects, topics and step-by-step lessons with videos, documents and rich text — all from the admin portal.' },
  { icon: Users,          title: 'Assign & onboard',         body: 'Invite your team, assign the right training to the right people, and bring new hires up to speed in days, not weeks.' },
  { icon: ClipboardCheck, title: 'Quizzes & progress',       body: 'Check understanding with quizzes and watch completion and scores update live across your whole team.' },
  { icon: Sparkles,       title: 'Built-in AI assistant',    body: 'Your team can ask questions and get answers grounded in your own documents, and you can auto-generate quizzes from any lesson.' },
  { icon: Palette,        title: 'Your brand, not ours',     body: 'Set your company name, logo and accent colour. The whole platform takes on your look — no mention of anyone else.' },
  { icon: BarChart3,      title: 'One place for everything',  body: 'Policies, SOPs, documents and training live together, so your team always knows where to look.' },
]

const STEPS = [
  { n: '1', title: 'Create your workspace', body: 'Sign up, name your company and set your branding in minutes.' },
  { n: '2', title: 'Add your content',      body: 'Build courses or upload your existing documents and videos.' },
  { n: '3', title: 'Invite your team',      body: 'Assign training and track who has completed what.' },
]

const PLAN_INCLUDES = [
  'Unlimited courses & lessons',
  'Your logo, name & colours',
  'AI assistant & quiz generation',
  'Progress tracking & quizzes',
  'Team invites & role management',
  'Email support',
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-800">
      {/* Nav */}
      <header className="sticky top-0 z-20 backdrop-blur bg-white/80 border-b border-slate-100">
        <nav className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-xl bg-violet-600 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </span>
            <span className="font-bold text-slate-900">{APP_NAME}</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-2">Sign in</Link>
            <Link href="/signup" className="text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-xl px-4 py-2 transition-colors">
              Start free trial
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-violet-50 to-white" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-4 pt-20 pb-16 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 text-violet-700 text-xs font-semibold px-3 py-1 mb-6">
            <Sparkles className="w-3.5 h-3.5" /> Training & onboarding, your way
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900 max-w-3xl mx-auto leading-[1.05]">
            Train your team.<br />Onboard faster.
          </h1>
          <p className="mt-6 text-lg text-slate-600 max-w-2xl mx-auto">
            {APP_NAME} gives your company a branded home for all its training — build courses, assign them,
            and track who's ready. Set it up today.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/signup" className="inline-flex items-center justify-center gap-2 min-h-[52px] px-7 rounded-xl bg-violet-600 text-white font-semibold hover:bg-violet-700 transition-colors w-full sm:w-auto">
              Start your free trial <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/preview/admin" className="inline-flex items-center justify-center gap-2 min-h-[52px] px-7 rounded-xl border-2 border-violet-200 bg-white text-violet-700 font-semibold hover:bg-violet-50 transition-colors w-full sm:w-auto">
              View live demo
            </Link>
          </div>
          <p className="mt-4 text-sm text-slate-400">3-day free trial · cancel anytime</p>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold text-slate-900">Everything your team needs to get up to speed</h2>
          <p className="mt-3 text-slate-600">One platform for courses, documents, quizzes and onboarding — under your own brand.</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(f => (
            <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-md transition-shadow">
              <span className="w-11 h-11 rounded-xl bg-violet-100 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-violet-700" />
              </span>
              <h3 className="font-bold text-slate-900 mb-1.5">{f.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-slate-50 border-y border-slate-100">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">Up and running in three steps</h2>
          <div className="grid gap-8 sm:grid-cols-3">
            {STEPS.map(s => (
              <div key={s.n} className="text-center">
                <span className="w-12 h-12 rounded-full bg-violet-600 text-white font-bold flex items-center justify-center mx-auto mb-4">{s.n}</span>
                <h3 className="font-bold text-slate-900 mb-1.5">{s.title}</h3>
                <p className="text-sm text-slate-600 max-w-xs mx-auto">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-3xl font-bold text-slate-900">Simple, flat pricing</h2>
          <p className="mt-3 text-slate-600">One plan with everything included. No per-seat surprises.</p>
        </div>
        <div className="max-w-md mx-auto rounded-3xl border-2 border-violet-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold text-violet-700 uppercase tracking-wide">Complete plan</p>
          <p className="mt-3 flex items-baseline gap-1">
            <span className="text-5xl font-extrabold text-slate-900">{PRICE.split('/')[0].trim()}</span>
            <span className="text-slate-500">/ {PRICE.split('/')[1]?.trim() || 'month'}</span>
          </p>
          <p className="mt-2 text-sm text-slate-500">Starts with a 3-day free trial.</p>
          <Link href="/signup" className="mt-6 flex items-center justify-center gap-2 min-h-[52px] rounded-xl bg-violet-600 text-white font-semibold hover:bg-violet-700 transition-colors">
            Start free trial <ArrowRight className="w-4 h-4" />
          </Link>
          <ul className="mt-6 space-y-3">
            {PLAN_INCLUDES.map(item => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                <Check className="w-4 h-4 text-violet-600 mt-0.5 shrink-0" /> {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-violet-600">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-white">
          <h2 className="text-3xl font-bold">Ready to train your team?</h2>
          <p className="mt-3 text-violet-100">Set up your branded training platform today.</p>
          <Link href="/signup" className="mt-7 inline-flex items-center justify-center gap-2 min-h-[52px] px-8 rounded-xl bg-white text-violet-700 font-semibold hover:bg-violet-50 transition-colors">
            Start your free trial <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100">
        <div className="mx-auto max-w-6xl px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-white" />
            </span>
            <span className="font-semibold text-slate-700">{APP_NAME}</span>
            <span className="text-slate-300">·</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="hover:text-slate-800">Terms</Link>
            <Link href="/privacy" className="hover:text-slate-800">Privacy</Link>
            <Link href="/login" className="hover:text-slate-800">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
