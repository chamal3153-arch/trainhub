import { NextRequest, NextResponse } from 'next/server'
import { resend, FROM } from '@/lib/resend'
import { nudgeEmail } from '@/lib/emails'
import { adminClient, requireAdmin, rowInOrg, userInOrg, SB_URL, SVC } from '@/lib/supabase/admin'

export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('Authorization')?.split(' ')[1]
    const caller = await requireAdmin(token)
    if (!caller) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const senderName = caller.name

    const { subject_id, user_id, due_date } = await req.json()
    if (!subject_id || !user_id) return NextResponse.json({ error: 'subject_id and user_id required' }, { status: 400 })

    // Both target rows must belong to the caller's organization.
    const [okUser, okSubject] = await Promise.all([
      userInOrg(user_id, caller.orgId),
      rowInOrg('subjects', subject_id, caller.orgId),
    ])
    if (!okUser || !okSubject) {
      return NextResponse.json({ error: 'User or subject not found in your organization' }, { status: 404 })
    }

    const sb = adminClient()
    const assigned_by = caller.userId

    // Insert or ignore duplicate — nudge always sends the reminder email.
    // org_id is set explicitly: service-role bypasses the auto-stamp trigger.
    const { data: assignment, error: assignErr } = await sb
      .from('assignments')
      .insert({ subject_id, user_id, assigned_by, due_date: due_date || null, org_id: caller.orgId })
      .select('id')
      .single()

    if (assignErr) {
      const isDupe = assignErr.message.includes('unique') || assignErr.code === '23505'
      if (!isDupe) {
        return NextResponse.json({ error: assignErr.message }, { status: 400 })
      }
      // Duplicate is fine — still send the reminder email below
    }

    // Fetch trainee email + name, and subject title for the notification email.
    // emailSent tells the page whether the email really went, so it never
    // says "sent" when only the record was saved.
    let emailSent = false
    if (resend) {
      const [userRes, subjectRes] = await Promise.all([
        fetch(`${SB_URL}/rest/v1/profiles?select=full_name,email&id=eq.${user_id}&limit=1`, {
          headers: { apikey: SVC, Authorization: `Bearer ${SVC}` },
        }).then(r => r.json()),
        fetch(`${SB_URL}/rest/v1/subjects?select=title,emoji&id=eq.${subject_id}&limit=1`, {
          headers: { apikey: SVC, Authorization: `Bearer ${SVC}` },
        }).then(r => r.json()),
      ])

      const profile = userRes?.[0]
      const subject = subjectRes?.[0]

      if (profile?.email && subject?.title) {
        const origin = req.headers.get('x-forwarded-host')
          ? `https://${req.headers.get('x-forwarded-host')}`
          : new URL(req.url).origin

        const { error: mailErr } = await resend.emails.send({
          from: FROM,
          to: profile.email,
          subject: `New training reminder: ${subject.emoji ?? ''} ${subject.title}`,
          html: nudgeEmail({
            userName: profile.full_name ?? profile.email.split('@')[0],
            subjectEmoji: subject.emoji ?? '📚',
            subjectTitle: subject.title,
            dueDate: due_date,
            appUrl: origin,
            senderName,
          }),
        })
        emailSent = !mailErr
        if (mailErr) console.error('nudge email failed:', mailErr.message)
      }
    }

    return NextResponse.json({ ok: true, id: assignment?.id, emailSent })
  } catch (e: any) {
    return NextResponse.json({ error: `Exception: ${e?.message ?? String(e)}` }, { status: 500 })
  }
}
