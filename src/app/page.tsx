import Link from 'next/link'
import { Space_Grotesk } from 'next/font/google'
import {
  Sprout, BookOpen, ClipboardCheck, Sparkles, Palette,
  Users, BarChart3, ArrowRight, Check, ArrowUpRight,
} from 'lucide-react'
import { APP_NAME, APP_TAGLINE } from '@/lib/brand'

// Display face shared with CostSaverAI's site, so the sister products read as one family.
const display = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
})

export const metadata = {
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description: `${APP_NAME} is a training and onboarding platform for small teams. Build courses, assign them to your staff and see who's finished, with your own branding. From the team at CostSaverAI.`,
}

const PRICE = process.env.NEXT_PUBLIC_PLAN_PRICE_LABEL ?? 'A$29.99 / month'
const PRICE_AMOUNT = PRICE.split('/')[0].trim()
const PRICE_PERIOD = PRICE.split('/')[1]?.trim() || 'month'

const PARENT_URL = 'https://costsaverai.com'

const FEED = [
  { emoji: '🌱', text: 'Priya finished Workplace Basics', meta: '100%' },
  { emoji: '✅', text: 'Food safety quiz passed', meta: '92%' },
  { emoji: '💬', text: 'Assistant answered “Where is the leave policy?”', meta: '2s' },
  { emoji: '📬', text: 'Reminder sent to 2 new starters', meta: 'auto' },
]

const FEATURES = [
  { icon: BookOpen,       title: 'Build your own courses',  body: 'Modules, topics and step-by-step lessons with video, documents and rich text, all from the admin portal.' },
  { icon: Users,          title: 'Assign and onboard',      body: 'Share one invite link, give each person the right training and get new starters confident in days.' },
  { icon: ClipboardCheck, title: 'Quizzes and progress',    body: 'Check what sank in with quick quizzes, and watch completion and scores update for the whole team.' },
  { icon: Sparkles,       title: 'AI teammate built in',    body: 'Staff ask questions and get answers from your own documents. Quizzes can be written for you from any lesson.' },
  { icon: Palette,        title: 'Your brand, not ours',    body: 'Your company name, logo and colour across the whole app. Your team only ever sees your business.' },
  { icon: BarChart3,      title: 'One place to look',       body: 'Policies, SOPs and training live together, so nobody has to dig through old emails or group chats.' },
]

const NUMBERS = [
  { value: '3 days', label: 'Free trial',     body: 'Try everything with your real team before you pay anything.' },
  { value: '1',      label: 'Flat price',     body: `${PRICE_AMOUNT} a ${PRICE_PERIOD} for the whole business, however many courses you build.` },
  { value: '0',      label: 'Per-seat fees',  body: 'Add your next hire without the bill going up.' },
  { value: '100%',   label: 'Your branding',  body: 'Your logo and colours on every screen your staff see.' },
]

const PAINS = [
  { emoji: '🔁', text: 'Explaining the same process to every new starter' },
  { emoji: '📂', text: 'Policies scattered across emails, drives and group chats' },
  { emoji: '❓', text: 'No idea who has actually read the safety procedure' },
  { emoji: '⏳', text: 'New hires taking weeks before they feel confident' },
]

const STEPS = [
  { n: '01', label: 'About 5 minutes',  title: 'Set up your workspace', body: 'Sign up, name your business and add your logo and colour.' },
  { n: '02', label: 'Write or upload',  title: 'Add your training',     body: 'Build courses in the editor, or upload the documents and videos you already have.' },
  { n: '03', label: 'One invite link',  title: 'Bring your team in',    body: 'Share the link, assign training and see who has finished what.' },
]

const PLAN_INCLUDES = [
  'Unlimited courses and lessons',
  'Your logo, name and colours',
  'AI assistant and quiz writing',
  'Progress tracking and quizzes',
  'Team invites and admin roles',
  'Email support',
]

function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const tile = size === 'lg' ? 'w-10 h-10' : 'w-9 h-9'
  return (
    <span className="flex items-center gap-2.5">
      <span className={`${tile} rounded-full bg-[#07061a] ring-1 ring-white/15 flex items-center justify-center shadow-[0_0_18px_-4px_rgba(52,211,153,0.6)]`}>
        <Sprout className="w-[55%] h-[55%] text-emerald-400" strokeWidth={2.2} />
      </span>
      <span className="font-display font-bold tracking-tight text-white text-[17px]">
        Train<span className="bg-gradient-to-r from-emerald-300 to-cyan-300 bg-clip-text text-transparent">Sprout</span>
      </span>
    </span>
  )
}

function Eyebrow({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] uppercase ${dark ? 'text-indigo-300' : 'text-indigo-600'}`}>
      <span className={`h-px w-8 ${dark ? 'bg-indigo-300/60' : 'bg-indigo-600/50'}`} />
      {children}
    </p>
  )
}

const primaryBtn =
  'inline-flex items-center justify-center gap-2 min-h-[52px] px-7 rounded-full font-semibold text-white ' +
  'bg-gradient-to-b from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 ' +
  'shadow-[0_10px_30px_-8px_rgba(99,102,241,0.8)] transition-colors'

export default function LandingPage() {
  return (
    <div className={`${display.variable} min-h-screen bg-[#F8FAFC] text-slate-700`}>
      {/* Floating nav */}
      <header className="fixed inset-x-0 top-3 z-40 px-3 sm:px-5">
        <nav className="mx-auto max-w-6xl h-16 px-3 sm:px-5 flex items-center justify-between rounded-2xl border border-white/10 bg-[#0b0a24]/75 backdrop-blur-md shadow-[0_10px_40px_-12px_rgba(7,6,26,0.6)]">
          <Link href="/" aria-label={`${APP_NAME} home`}><Logo /></Link>
          <div className="hidden md:flex items-center gap-8 text-sm text-slate-300">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#pricing" className="hover:text-white">Pricing</a>
          </div>
          <div className="flex items-center gap-1 sm:gap-3">
            <Link href="/login" className="text-sm font-medium text-slate-300 hover:text-white px-3 py-2">Sign in</Link>
            <Link href="/signup" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-white rounded-full px-5 py-2.5 bg-gradient-to-b from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 shadow-[0_6px_20px_-6px_rgba(99,102,241,0.9)]">
              Free trial <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="p-2 sm:p-4">
        <div className="relative overflow-hidden rounded-[28px] bg-[#07061a]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_75%_0%,rgba(124,58,237,0.45),transparent_60%),radial-gradient(ellipse_60%_50%_at_10%_100%,rgba(79,70,229,0.35),transparent_60%)]" aria-hidden />
          <div className="absolute inset-0 opacity-[0.05] bg-[linear-gradient(rgba(255,255,255,0.8)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.8)_1px,transparent_1px)] bg-[size:56px_56px]" aria-hidden />

          <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-36 pb-20 md:pt-44 md:pb-28 grid grid-cols-1 gap-14 lg:grid-cols-[1.25fr_1fr] items-center">
            <div>
              <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] uppercase text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                Staff training for small teams · by CostSaverAI
              </p>
              <h1 className="font-display mt-6 text-[44px] leading-[1.02] sm:text-6xl md:text-7xl font-bold tracking-tight text-white">
                Train them once.{' '}
                <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-indigo-200 bg-clip-text text-transparent">
                  Stop repeating yourself.
                </span>
              </h1>
              <p className="mt-7 text-lg text-slate-300 max-w-xl leading-relaxed">
                {APP_NAME} gives your business one branded home for its training. Build your courses, invite your
                team and see who&apos;s ready, without explaining the same thing to every new starter.
              </p>
              <div className="mt-9 flex flex-col sm:flex-row gap-3">
                <Link href="/signup" className={primaryBtn}>
                  Start your free 3-day trial <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/preview/admin" className="inline-flex items-center justify-center min-h-[52px] px-7 rounded-full border border-white/15 bg-white/5 text-white font-semibold hover:bg-white/10 transition-colors">
                  See the live demo
                </Link>
              </div>
              <p className="mt-5 text-sm text-slate-400">
                {PRICE_AMOUNT} a {PRICE_PERIOD}, flat. No per-seat fees. No card needed to start.
              </p>
            </div>

            {/* Example activity card */}
            <div className="relative">
              <div className="rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur p-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between mb-4">
                  <p className="flex items-center gap-2 text-[11px] font-semibold tracking-wider uppercase text-slate-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" /> This week on your team
                  </p>
                  <span className="font-mono text-[11px] text-slate-500">example</span>
                </div>
                <ul className="space-y-2.5">
                  {FEED.map(item => (
                    <li key={item.text} className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3">
                      <span className="text-lg" aria-hidden>{item.emoji}</span>
                      <span className="flex-1 min-w-0 truncate text-sm text-slate-200">{item.text}</span>
                      <span className="font-mono text-xs font-semibold text-emerald-300">{item.meta}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 pt-4 border-t border-white/10 flex items-end justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">Training completed this month</p>
                    <p className="font-display text-3xl font-bold text-white mt-1">87%</p>
                  </div>
                  <svg viewBox="0 0 120 40" className="w-32 h-10" aria-hidden>
                    <defs>
                      <linearGradient id="spark" x1="0" x2="1"><stop offset="0" stopColor="#818cf8" /><stop offset="1" stopColor="#34d399" /></linearGradient>
                    </defs>
                    <path d="M2 34 L18 30 L32 31 L46 24 L60 25 L74 17 L88 15 L102 9 L118 5" fill="none" stroke="url(#spark)" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-5 sm:px-8 py-24 scroll-mt-24">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-end mb-14">
          <div>
            <Eyebrow>What you get</Eyebrow>
            <h2 className="font-display mt-5 text-4xl sm:text-5xl font-bold tracking-tight text-[#07061a] leading-[1.05]">
              Everything a new starter needs, <span className="text-indigo-600">in one place.</span>
            </h2>
          </div>
          <p className="text-slate-500 leading-relaxed lg:text-right">
            No new habits to learn. Put your know-how in once, and your team can find it, learn it and prove they&apos;ve got it.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(f => (
            <div key={f.title} className="group rounded-3xl border border-slate-200/80 bg-white p-7 hover:border-indigo-200 hover:shadow-[0_20px_50px_-20px_rgba(79,70,229,0.35)] transition-all">
              <span className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-5 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <f.icon className="w-5 h-5" />
              </span>
              <h3 className="font-display text-lg font-bold text-[#07061a] mb-2">{f.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* By the numbers */}
      <section className="border-y border-slate-200/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-20">
          <Eyebrow>By the numbers</Eyebrow>
          <h2 className="font-display mt-5 text-3xl sm:text-4xl font-bold tracking-tight text-[#07061a]">Simple on purpose.</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {NUMBERS.map(n => (
              <div key={n.label} className="rounded-3xl bg-[#F8FAFC] border border-slate-200/70 p-6">
                <p className="font-display text-4xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">{n.value}</p>
                <p className="mt-2 font-semibold text-[#07061a]">{n.label}</p>
                <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">{n.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sound familiar */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-24 grid grid-cols-1 gap-12 lg:grid-cols-2 items-center">
        <div>
          <Eyebrow>Sound familiar?</Eyebrow>
          <h2 className="font-display mt-5 text-4xl sm:text-5xl font-bold tracking-tight text-[#07061a] leading-[1.05]">
            Your best people are <span className="text-indigo-600">stuck being the manual.</span>
          </h2>
          <p className="mt-6 text-slate-500 leading-relaxed max-w-lg">
            Small teams don&apos;t lack good people. They lack time, because the same few people answer the same
            questions every week. {APP_NAME} takes that off their plate.
          </p>
          <Link href="/signup" className={`${primaryBtn} mt-8`}>
            Start your free trial <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <ul className="space-y-3">
          {PAINS.map(p => (
            <li key={p.text} className="flex items-center gap-4 rounded-2xl bg-white border border-slate-200/80 px-5 py-4 shadow-sm">
              <span className="text-xl" aria-hidden>{p.emoji}</span>
              <span className="flex-1 text-[15px] text-slate-700">{p.text}</span>
              <span className="w-7 h-7 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center text-sm font-bold" aria-hidden>✕</span>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section id="how" className="bg-white border-y border-slate-200/70 scroll-mt-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-24">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="font-display mt-5 text-4xl sm:text-5xl font-bold tracking-tight text-[#07061a]">Three steps. No surprises.</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map(s => (
              <li key={s.n} className="relative rounded-3xl border border-slate-200/80 bg-[#F8FAFC] p-7">
                <span className="font-display text-5xl font-bold text-indigo-100">{s.n}</span>
                <p className="mt-3 text-[11px] font-semibold tracking-[0.18em] uppercase text-indigo-600">{s.label}</p>
                <h3 className="font-display mt-1.5 text-xl font-bold text-[#07061a]">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-500 leading-relaxed">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-5 sm:px-8 py-24 scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="flex justify-center"><Eyebrow>Pricing</Eyebrow></div>
          <h2 className="font-display mt-5 text-4xl sm:text-5xl font-bold tracking-tight text-[#07061a]">
            One plan. <span className="text-indigo-600">Everything in it.</span>
          </h2>
          <p className="mt-4 text-slate-500">A flat price for your whole business. No per-seat surprises.</p>
        </div>
        <div className="max-w-md mx-auto rounded-[28px] bg-[#07061a] p-8 text-white relative overflow-hidden shadow-[0_30px_80px_-30px_rgba(79,70,229,0.7)]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_100%_0%,rgba(124,58,237,0.45),transparent_60%)]" aria-hidden />
          <div className="relative">
            <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-indigo-300">Complete plan</p>
            <p className="mt-4 flex items-baseline gap-2">
              <span className="font-display text-6xl font-bold">{PRICE_AMOUNT}</span>
              <span className="text-slate-400">/ {PRICE_PERIOD}</span>
            </p>
            <p className="mt-2 text-sm text-slate-400">Starts with a 3-day free trial.</p>
            <Link href="/signup" className={`${primaryBtn} mt-7 w-full`}>
              Start free trial <ArrowRight className="w-4 h-4" />
            </Link>
            <ul className="mt-7 space-y-3">
              {PLAN_INCLUDES.map(item => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-200">
                  <span className="w-5 h-5 rounded-full bg-emerald-400/15 text-emerald-300 flex items-center justify-center shrink-0 mt-px">
                    <Check className="w-3 h-3" strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Sister company */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 pb-24">
        <a
          href={PARENT_URL}
          target="_blank"
          rel="noopener"
          className="group flex flex-col sm:flex-row sm:items-center gap-5 rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-7 hover:border-indigo-200 hover:shadow-[0_20px_50px_-20px_rgba(79,70,229,0.35)] transition-all"
        >
          <span className="w-12 h-12 rounded-2xl bg-[#07061a] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-indigo-300" />
          </span>
          <span className="flex-1">
            <span className="block text-[11px] font-semibold tracking-[0.22em] uppercase text-indigo-600">From the team at CostSaverAI</span>
            <span className="mt-1.5 block text-slate-600">
              {APP_NAME} is made by <span className="font-semibold text-[#07061a]">CostSaverAI</span>, who automate the boring parts of small businesses across Australia, New Zealand and the UK.
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
            Visit CostSaverAI <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </span>
        </a>
      </section>

      {/* Final CTA + footer */}
      <footer className="p-2 sm:p-4 pt-0 sm:pt-0">
        <div className="relative overflow-hidden rounded-[28px] bg-[#07061a] text-white">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_20%_0%,rgba(79,70,229,0.4),transparent_60%)]" aria-hidden />
          <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-20 pb-10">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.4fr_1fr]">
              <div>
                <Eyebrow dark>Get started</Eyebrow>
                <h2 className="font-display mt-5 text-4xl sm:text-5xl font-bold tracking-tight leading-[1.05]">
                  Which process would you most like to <span className="bg-gradient-to-r from-indigo-300 to-violet-300 bg-clip-text text-transparent">stop explaining?</span>
                </h2>
                <p className="mt-5 text-slate-400 max-w-lg">Put it in {APP_NAME} today and send your team the link. It&apos;s free for 3 days.</p>
                <Link href="/signup" className={`${primaryBtn} mt-8`}>
                  Start your free trial <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-8 text-sm">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-slate-500 mb-4">Product</p>
                  <ul className="space-y-2.5 text-slate-300">
                    <li><a href="#features" className="hover:text-white">Features</a></li>
                    <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
                    <li><Link href="/preview/admin" className="hover:text-white">Live demo</Link></li>
                    <li><Link href="/login" className="hover:text-white">Sign in</Link></li>
                  </ul>
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-slate-500 mb-4">Company</p>
                  <ul className="space-y-2.5 text-slate-300">
                    <li><a href={PARENT_URL} target="_blank" rel="noopener" className="hover:text-white">CostSaverAI</a></li>
                    <li><Link href="/terms" className="hover:text-white">Terms</Link></li>
                    <li><Link href="/privacy" className="hover:text-white">Privacy</Link></li>
                  </ul>
                </div>
              </div>
            </div>

            <p className="font-display mt-16 text-center text-[17vw] lg:text-[200px] leading-none font-bold tracking-tighter text-white/[0.05] select-none" aria-hidden>
              {APP_NAME}
            </p>

            <div className="mt-6 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
              <Logo />
              <p>© {new Date().getFullYear()} {APP_NAME}. A CostSaverAI product.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
