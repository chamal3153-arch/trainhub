import { Resend } from 'resend'
import { DEFAULT_EMAIL_FROM } from '@/lib/brand'

const key = process.env.RESEND_API_KEY

export const resend = key ? new Resend(key) : null

export const FROM = process.env.RESEND_FROM ?? DEFAULT_EMAIL_FROM
