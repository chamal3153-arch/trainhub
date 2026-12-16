import type { Metadata } from 'next'
import { APP_NAME, LEGAL_ENTITY, LEGAL_JURISDICTION } from '@/lib/brand'
import { LegalPage, LEGAL_CONTACT } from '@/components/legal/LegalPage'

export const metadata: Metadata = { title: `Terms of service · ${APP_NAME}` }

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service">
      <p>These terms apply when you use {APP_NAME}, operated by {LEGAL_ENTITY}. By using it, you agree to them. If you accept on behalf of an organization, you confirm you are authorized to bind that organization.</p>

      <h2>Your account</h2>
      <p>Your organization&apos;s administrator manages your access. Keep your sign-in details safe, because you are responsible for what happens on your account.</p>

      <h2>Your content</h2>
      <p>You and your organization own the training material and answers you add. You allow us to store and process it only to run the service for you.</p>

      <h2>Fair use</h2>
      <p>Don&apos;t use {APP_NAME} for anything unlawful, try to break or overload it, or try to reach other people&apos;s data.</p>

      <h2>AI assistant</h2>
      <p>Answers from the AI assistant can be wrong. Check anything important before you rely on it.</p>

      <h2>Paid plans and trials</h2>
      <p>Paid plans are billed in advance on a recurring basis through our payment processor, Stripe. Where a free trial is offered, it converts to a paid subscription unless cancelled before it ends. Your organization&apos;s administrator can manage or cancel the plan at any time from the Billing page; cancellation takes effect at the end of the current billing period, and fees already paid are non-refundable except where the law requires otherwise.</p>

      <h2>The service</h2>
      <p>We work to keep {APP_NAME} running well, but we provide it as it is and can&apos;t promise it will always be available or free of errors. To the maximum extent the law allows, we aren&apos;t responsible for indirect losses from using it, and our total liability for any claim relating to the service will not exceed the amount you paid us for it in the twelve months before the claim.</p>

      <h2>Governing law</h2>
      <p>These terms are governed by the laws of {LEGAL_JURISDICTION}, and the courts there have jurisdiction over any dispute, except where your local consumer law gives you other rights.</p>

      <h2>Changes</h2>
      <p>We may update these terms. When we do, we&apos;ll change the date at the top of this page.</p>

      <h2>Contact</h2>
      <p>Questions about these terms: <a className="text-violet-600" href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a></p>
    </LegalPage>
  )
}
