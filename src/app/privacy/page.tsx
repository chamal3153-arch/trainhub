import type { Metadata } from 'next'
import { APP_NAME } from '@/lib/brand'
import { LegalPage, LEGAL_CONTACT } from '@/components/legal/LegalPage'

export const metadata: Metadata = { title: `Privacy policy · ${APP_NAME}` }

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <p>This policy explains what {APP_NAME} collects when you use it, why, and who helps us run it.</p>

      <h2>What we collect</h2>
      <ul>
        <li>Your name and email address. If you sign in with Google, we also receive your Google profile name and picture.</li>
        <li>The organization you belong to and your role in it.</li>
        <li>Your training progress, quiz answers and scores, and what you type into the app, including questions to the AI assistant.</li>
        <li>Your organization&apos;s subscription status. Card details are handled by Stripe and never stored by us.</li>
      </ul>

      <h2>How we use it</h2>
      <p>We use this information to run your account, show your training and results to you and to your organization&apos;s administrators, send the emails the service needs (such as invites and reminders), and answer your questions to the AI assistant. We don&apos;t sell your information or use it for advertising.</p>

      <h2>Google sign-in</h2>
      <p>When you sign in with Google, we use only your name, email address and profile picture, and only to sign you in and show who you are. Our use of information received from Google APIs follows the Google API Services User Data Policy, including its Limited Use requirements.</p>

      <h2>Services that process data for us</h2>
      <ul>
        <li>Supabase, for the database and sign-in.</li>
        <li>Cloudflare, for hosting.</li>
        <li>Resend, for email.</li>
        <li>Stripe, for payments.</li>
        <li>DeepSeek, to answer questions to the AI assistant and write quizzes. Questions and the relevant training documents are sent to it for that purpose.</li>
        <li>Anthropic, to read uploaded PDF documents.</li>
      </ul>

      <h2>Keeping and deleting your information</h2>
      <p>We keep your information while your account is active. To have it deleted, ask your organization&apos;s administrator or email us.</p>

      <h2>Contact</h2>
      <p>Questions about this policy: <a className="text-violet-600" href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a></p>
    </LegalPage>
  )
}
