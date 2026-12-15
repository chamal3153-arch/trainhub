import Link from 'next/link'
import { APP_NAME } from '@/lib/brand'

export const metadata = { title: `Terms of Service — ${APP_NAME}` }

// NOTE: This is a standard SaaS terms template. Replace the [bracketed]
// placeholders with your real details and have a lawyer review it before you
// rely on it — it is a starting point, not legal advice.
const COMPANY = '[Company Legal Name]'
const CONTACT = '[legal@yourdomain.com]'
const JURISDICTION = '[Your Country / State]'
const EFFECTIVE = 'December 15, 2026'

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-16 px-4">
      <article className="mx-auto max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-12 text-slate-700 leading-relaxed">
        <Link href="/login" className="text-sm text-violet-600 hover:underline">← Back</Link>
        <h1 className="text-3xl font-bold text-slate-900 mt-4 mb-2">Terms of Service</h1>
        <p className="text-sm text-slate-400 mb-8">Effective {EFFECTIVE}</p>

        <p className="mb-6">
          These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of {APP_NAME}
          (the &ldquo;Service&rdquo;), operated by {COMPANY} (&ldquo;we&rdquo;, &ldquo;us&rdquo;). By
          creating an account or using the Service you agree to these Terms. If you are using the
          Service on behalf of an organization, you represent that you are authorized to bind that
          organization to these Terms.
        </p>

        <Section n="1" title="The Service">
          {APP_NAME} is a training and onboarding platform that lets organizations create, assign and
          track learning content for their team members. We may update, add or remove features over
          time.
        </Section>

        <Section n="2" title="Accounts and organizations">
          You are responsible for the activity under your account and for keeping your credentials
          secure. An organization administrator controls who may join that organization and what
          content and data they can access. You must provide accurate information and be at least the
          age of majority in your jurisdiction.
        </Section>

        <Section n="3" title="Subscriptions, billing and trials">
          Paid plans are billed in advance on a recurring basis through our payment processor
          (Stripe). Where offered, a free trial converts to a paid subscription unless cancelled
          before it ends. Fees are non-refundable except where required by law. You can cancel at any
          time from the billing settings; cancellation takes effect at the end of the current billing
          period. We may change pricing with reasonable notice.
        </Section>

        <Section n="4" title="Your content">
          You retain all rights to the content your organization uploads (&ldquo;Customer
          Content&rdquo;). You grant us a limited license to host, process and display Customer Content
          solely to provide the Service. You are responsible for having the rights to the content you
          upload and for ensuring it is lawful.
        </Section>

        <Section n="5" title="Acceptable use">
          You agree not to misuse the Service, including by attempting to access data belonging to
          other organizations, reverse-engineering the Service, uploading malware, infringing others&rsquo;
          rights, or using the Service to send unlawful or abusive content. Automated features
          (including AI assistance) are provided to support learning and may be rate-limited.
        </Section>

        <Section n="6" title="AI features">
          The Service may use AI to answer questions and generate quizzes from your content. AI output
          can be inaccurate or incomplete and should be reviewed before being relied upon. You are
          responsible for how you use AI-generated output.
        </Section>

        <Section n="7" title="Availability and changes">
          We aim to keep the Service available but do not guarantee uninterrupted access. We may
          suspend or discontinue features, and may suspend accounts that violate these Terms.
        </Section>

        <Section n="8" title="Disclaimers and limitation of liability">
          The Service is provided &ldquo;as is&rdquo; without warranties of any kind to the maximum
          extent permitted by law. To the maximum extent permitted by law, our total liability arising
          out of or relating to the Service will not exceed the amount you paid us in the twelve months
          before the event giving rise to the claim.
        </Section>

        <Section n="9" title="Termination">
          You may stop using the Service at any time. We may terminate or suspend access for breach of
          these Terms. On termination your right to use the Service ends; we may delete Customer
          Content after a reasonable period in line with our Privacy Policy.
        </Section>

        <Section n="10" title="Governing law">
          These Terms are governed by the laws of {JURISDICTION}, without regard to conflict-of-law
          rules. Courts located in {JURISDICTION} have exclusive jurisdiction over any dispute.
        </Section>

        <Section n="11" title="Contact">
          Questions about these Terms? Contact us at {CONTACT}.
        </Section>

        <p className="mt-10 text-sm text-slate-400">
          See also our <Link href="/privacy" className="text-violet-600 hover:underline">Privacy Policy</Link>.
        </p>
      </article>
    </main>
  )
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="text-lg font-bold text-slate-900 mb-2">{n}. {title}</h2>
      <p>{children}</p>
    </section>
  )
}
