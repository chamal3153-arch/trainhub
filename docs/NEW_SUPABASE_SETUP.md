# Setting up a fresh Supabase project for TrainSprout

This is the checklist for standing up TrainSprout on a **new Supabase project**
(for example, your own account rather than a client's). Order matters.

## 1. Create the project
1. supabase.com → **New project**. Pick a name (e.g. `mylearning-prod`) and a
   region close to your users. **Save the database password** somewhere safe.
2. Wait for it to finish provisioning.

## 2. Create the database schema (one paste)
1. **SQL Editor → New query**.
2. Paste the entire contents of [`supabase/full_setup.sql`](../supabase/full_setup.sql)
   and click **Run**. It creates every table, function, RLS policy,
   multi-tenancy, billing columns, per-org branding, and the `avatars` +
   `branding` storage buckets. It is idempotent, so re-running is safe.
3. Sanity check — run:
   ```sql
   select id from storage.buckets order by id;              -- expect: avatars, branding
   select column_name from information_schema.columns
     where table_name = 'organizations'
       and column_name in ('logo_url','brand_color');       -- expect: 2 rows
   ```

## 3. Configure Auth
1. **Authentication → Providers → Email**: enable it.
2. **Google** (only if you use Google sign-in):
   - In Google Cloud Console, create an OAuth client (Web application).
   - Authorized redirect URI: `https://<PROJECT_REF>.supabase.co/auth/v1/callback`
   - Put the Client ID + Secret into Supabase → Auth → Providers → Google.
3. **Authentication → URL Configuration**:
   - **Site URL**: your app's URL (e.g. `https://app.yourdomain.com`).
   - **Redirect URLs**: add your app URL and `http://localhost:3000` for local dev.

## 4. Wire the app to the new project
Copy these from **Project Settings → API** and set them wherever the app runs
(local `.env.local`, and your host — Cloudflare/Wrangler or Vercel):

| Variable | Where to find it | Required |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Settings → API → Project URL | ✅ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API → anon public key | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | Settings → API → service_role key (**secret**) | ✅ |
| `RESEND_API_KEY` | Resend dashboard | for emails |
| `RESEND_FROM` | e.g. `TrainSprout <onboarding@resend.dev>` | for emails |
| `ANTHROPIC_API_KEY` (server secret only, never `NEXT_PUBLIC_`) | Anthropic console | for AI chat and quiz generation |
| `STRIPE_SECRET_KEY` | Stripe dashboard | for billing |
| `STRIPE_PRICE_ID` | Stripe → your A$29.99/mo price | for billing |
| `STRIPE_WEBHOOK_SECRET` | Stripe → webhook signing secret | for billing |
| `NEXT_PUBLIC_PLAN_PRICE_LABEL` | e.g. `A$29.99 / month` | optional |
| `CRON_SECRET` | any random string | for reminder cron |

Also update `wrangler.toml` (and `next.config.ts` if it hardcodes the URL for
image domains) to the new project ref.

> ⚠️ `SUPABASE_SERVICE_ROLE_KEY` and `STRIPE_SECRET_KEY` are secrets — never
> commit them. Keep them in `.env.local` (git-ignored) and your host's secret store.

## 5. Create the first admin
1. Deploy the app pointed at the new project (or run it locally).
2. Go to **/signup**, create your company + admin account. The signup flow
   creates the organization and makes you its admin.
3. Log in → **Settings → Branding** to set the company name, logo and accent
   colour.

## 6. (Optional) Billing
See Stripe setup: create a product + an A$29.99/mo recurring price, set the three
`STRIPE_*` vars, and point a Stripe webhook at `/api/stripe/webhook`.

---
Nothing from the original client's project carries over — this is a clean,
independent install.
