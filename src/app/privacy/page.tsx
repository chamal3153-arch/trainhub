import Link from 'next/link'
import { APP_NAME } from '@/lib/brand'

export const metadata = { title: `Privacy Policy — ${APP_NAME}` }

// NOTE: This is a standard SaaS privacy template. Replace the [bracketed]
// placeholders with your real details and have a lawyer review it before you
// rely on it — it is a starting point, not legal advice.
const COMPANY = '[Company Legal Name]'
const CONTACT = '[privacy@yourdomain.com]'
const EFFECTIVE = 'December 15, 2026'

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-16 px-4">
      <article className="mx-auto max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-12 text-slate-700 leading-relaxed">
        <Link href="/login" className="text-sm text-violet-600 hover:underline">← Back</Link>
        <h1 className="text-3xl font-bold text-slate-900 mt-4 mb-2">Privacy Policy</h1>
        <p className="text-sm text-slate-400 mb-8">Effective {EFFECTIVE}</p>

        <p className="mb-6">
          This Privacy Policy explains how {COMPANY} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) collects,
          uses and protects personal information when you use {APP_NAME} (the &ldquo;Service&rdquo;).
        </p>

        <Section n="1" title="Information we collect">
          <ul className="list-disc pl-6 space-y-1">
            <li><strong>Account data</strong> — name, email and role when you or your administrator create an account.</li>
            <li><strong>Organization content</strong> — the training material, documents and progress records your organization adds to the Service.</li>
            <li><strong>Usage data</strong> — basic logs needed to operate and secure the Service (for example sign-in events and feature usage).</li>
            <li><strong>Payment data</strong> — handled by our payment processor (Stripe); we do not store full card numbers.</li>
          </ul>
        </Section>

        <Section n="2" title="How we use information">
          We use personal information to provide and secure the Service, authenticate users, process
          subscriptions, provide support, send service-related email, and improve the product. AI
          features process your organization&rsquo;s content only to generate answers and quizzes for
          that same organization.
        </Section>

        <Section n="3" title="How we share information">
          We share personal information only with service providers that help us run the Service
          (such as hosting, database, email and payment providers), and only as needed. We do not sell
          personal information. We may disclose information if required by law.
        </Section>

        <Section n="4" title="Sub-processors">
          We rely on reputable providers including our cloud host, database and authentication
          provider (Supabase), email provider (Resend), payment processor (Stripe) and AI provider
          (Anthropic). Each processes data only to provide its part of the Service.
        </Section>

        <Section n="5" title="Data retention">
          We keep personal information for as long as your account is active and as needed to provide
          the Service. After an account or organization is closed we delete or anonymize personal
          information within a reasonable period, except where we must retain it to comply with law.
        </Section>

        <Section n="6" title="Security">
          We use technical and organizational measures to protect data, including encryption in
          transit, row-level isolation between organizations, and least-privilege access. No system is
          perfectly secure, but we work to protect your information.
        </Section>

        <Section n="7" title="Your rights">
          Depending on where you live, you may have rights to access, correct, export or delete your
          personal information. To exercise them, contact us at {CONTACT} or ask your organization
          administrator, who controls your organization&rsquo;s data.
        </Section>

        <Section n="8" title="International transfers">
          Your information may be processed in countries other than your own. Where required, we use
          appropriate safeguards for such transfers.
        </Section>

        <Section n="9" title="Changes">
          We may update this Policy from time to time. We will post the updated version here and change
          the effective date above.
        </Section>

        <Section n="10" title="Contact">
          Questions about privacy? Contact us at {CONTACT}.
        </Section>

        <p className="mt-10 text-sm text-slate-400">
          See also our <Link href="/terms" className="text-violet-600 hover:underline">Terms of Service</Link>.
        </p>
      </article>
    </main>
  )
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="text-lg font-bold text-slate-900 mb-2">{n}. {title}</h2>
      <div>{children}</div>
    </section>
  )
}
