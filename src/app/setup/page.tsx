import { redirect } from 'next/navigation'

// The old local-setup guide is for developers only and is not shown in production.
export default function Setup() {
  redirect('/login')
}
