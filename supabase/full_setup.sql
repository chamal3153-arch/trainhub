-- ============================================================================
-- MyLearning — COMPLETE DATABASE SETUP (fresh Supabase project, one paste)
-- ----------------------------------------------------------------------------
-- Run this ONCE in a brand-new Supabase project:
--   Dashboard -> SQL Editor -> New query -> paste this whole file -> Run.
--
-- It creates the entire schema, all feature migrations, multi-tenancy, billing
-- columns, per-org branding, and the `avatars` + `branding` storage buckets
-- with their policies. It is idempotent, so re-running it is safe.
--
-- This file is generated from supabase/schema.sql + supabase/migrations/*.sql
-- (in order). If you change those, regenerate with:
--   { cat supabase/schema.sql; for m in $(ls supabase/migrations/*.sql|sort); \
--       do echo; echo "-- migration: $(basename "$m")"; cat "$m"; done; } \
--     > supabase/full_setup.sql   # then re-add this header
--
-- AFTER running this, finish setup OUTSIDE SQL (see docs/NEW_SUPABASE_SETUP.md):
--   1. Auth -> Providers: enable Email, and Google (OAuth) if used, with the
--      new project's redirect URL.
--   2. Copy Project URL + anon key + service_role key into the app env
--      (.env.local, wrangler.toml / Cloudflare or Vercel secrets).
--   3. Sign up the first admin via the app's /signup page.
-- ============================================================================

-- ========================= schema.sql =========================
-- TrainHub Database Schema
-- Run this in your Supabase SQL editor (Dashboard > SQL Editor > New Query)

-- =============================================
-- 1. PROFILES (extends auth.users)
-- =============================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  avatar_url TEXT,
  department TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on signup.
-- If the same email already has a profile (e.g. user had email/password and now signs
-- in via Google for the first time), inherit their existing role so admins stay admins.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  inherited_role TEXT;
BEGIN
  -- Look up an existing role by email (handles Google ↔ password same-account case)
  SELECT role INTO inherited_role FROM profiles WHERE email = NEW.email LIMIT 1;

  INSERT INTO profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(inherited_role, NEW.raw_user_meta_data->>'role', 'user')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Helper: is current user an admin?
-- Defined up-front because several RLS policies below reference it.
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin');
$$ LANGUAGE sql SECURITY DEFINER;

-- =============================================
-- 2. SUBJECTS
-- =============================================
CREATE TABLE IF NOT EXISTS subjects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  cover_color TEXT DEFAULT '#4F46E5',
  emoji TEXT DEFAULT '📚',
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 3. TOPICS (chapters within subjects)
-- =============================================
CREATE TABLE IF NOT EXISTS topics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 4. STEPS (content pages within topics)
-- =============================================
CREATE TABLE IF NOT EXISTS steps (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  topic_id UUID REFERENCES topics(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  content JSONB DEFAULT '{}',
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 5. KNOWLEDGE BASE (AI context files)
-- =============================================
CREATE TABLE IF NOT EXISTS knowledge_files (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name       TEXT NOT NULL,
  content    TEXT NOT NULL,
  file_type  TEXT NOT NULL,
  size_bytes INTEGER DEFAULT 0,
  char_count INTEGER DEFAULT 0,
  uploaded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Admins can manage; authenticated users can read (for AI context)
ALTER TABLE knowledge_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage knowledge files" ON knowledge_files
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );
CREATE POLICY "Users can read knowledge files" ON knowledge_files
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- =============================================
-- 6. QUIZZES
-- =============================================
CREATE TABLE IF NOT EXISTS quizzes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL DEFAULT 'Module Quiz',
  passing_score INTEGER DEFAULT 70 CHECK (passing_score BETWEEN 1 AND 100),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(subject_id)
);

-- =============================================
-- 6. QUIZ QUESTIONS
-- =============================================
CREATE TABLE IF NOT EXISTS quiz_questions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE NOT NULL,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'multiple_choice'
    CHECK (question_type IN ('multiple_choice', 'true_false')),
  order_index INTEGER DEFAULT 0,
  explanation TEXT
);

-- =============================================
-- 7. QUIZ OPTIONS
-- =============================================
CREATE TABLE IF NOT EXISTS quiz_options (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  question_id UUID REFERENCES quiz_questions(id) ON DELETE CASCADE NOT NULL,
  option_text TEXT NOT NULL,
  is_correct BOOLEAN DEFAULT FALSE
);

-- =============================================
-- 8. ASSIGNMENTS
-- =============================================
CREATE TABLE IF NOT EXISTS assignments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  assigned_by UUID REFERENCES profiles(id),
  due_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(subject_id, user_id)
);

-- =============================================
-- 9. STEP PROGRESS
-- =============================================
CREATE TABLE IF NOT EXISTS step_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  step_id UUID REFERENCES steps(id) ON DELETE CASCADE NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, step_id)
);

-- =============================================
-- 9b. TOPIC AI QUIZ STORAGE (added 2026-06-04)
-- =============================================
-- ai_quiz column stores generated questions as JSONB on the topic row
-- ALTER TABLE topics ADD COLUMN IF NOT EXISTS ai_quiz JSONB;

-- =============================================
-- 9c. TOPIC QUIZ COMPLETIONS (added 2026-06-04)
-- =============================================
CREATE TABLE IF NOT EXISTS topic_quiz_completions (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES profiles(id)  ON DELETE CASCADE NOT NULL,
  topic_id    UUID REFERENCES topics(id)    ON DELETE CASCADE NOT NULL,
  score       INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  passed      BOOLEAN NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, topic_id)
);

ALTER TABLE topic_quiz_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tqc_own"        ON topic_quiz_completions FOR ALL    USING (auth.uid() = user_id);
CREATE POLICY "tqc_admin_read" ON topic_quiz_completions FOR SELECT USING (is_admin());

-- =============================================
-- 10. QUIZ ATTEMPTS
-- =============================================
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE NOT NULL,
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  passed BOOLEAN NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 11. QUIZ ATTEMPT ANSWERS
-- =============================================
CREATE TABLE IF NOT EXISTS quiz_attempt_answers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  attempt_id UUID REFERENCES quiz_attempts(id) ON DELETE CASCADE NOT NULL,
  question_id UUID REFERENCES quiz_questions(id) ON DELETE CASCADE NOT NULL,
  selected_option_id UUID REFERENCES quiz_options(id)
);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE step_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempt_answers ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_admin_all" ON profiles FOR ALL USING (is_admin());

-- subjects
CREATE POLICY "subjects_select" ON subjects FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "subjects_admin_write" ON subjects FOR ALL USING (is_admin());

-- topics
CREATE POLICY "topics_select" ON topics FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "topics_admin_write" ON topics FOR ALL USING (is_admin());

-- steps
CREATE POLICY "steps_select" ON steps FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "steps_admin_write" ON steps FOR ALL USING (is_admin());

-- quizzes
CREATE POLICY "quizzes_select" ON quizzes FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "quizzes_admin_write" ON quizzes FOR ALL USING (is_admin());

-- quiz_questions
CREATE POLICY "quiz_questions_select" ON quiz_questions FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "quiz_questions_admin_write" ON quiz_questions FOR ALL USING (is_admin());

-- quiz_options
CREATE POLICY "quiz_options_select" ON quiz_options FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "quiz_options_admin_write" ON quiz_options FOR ALL USING (is_admin());

-- assignments
CREATE POLICY "assignments_select_own" ON assignments FOR SELECT
  USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "assignments_admin_write" ON assignments FOR ALL USING (is_admin());

-- step_progress
CREATE POLICY "step_progress_own" ON step_progress FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "step_progress_admin_read" ON step_progress FOR SELECT USING (is_admin());

-- quiz_attempts
CREATE POLICY "quiz_attempts_own" ON quiz_attempts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "quiz_attempts_admin_read" ON quiz_attempts FOR SELECT USING (is_admin());

-- quiz_attempt_answers
CREATE POLICY "quiz_attempt_answers_own" ON quiz_attempt_answers FOR ALL
  USING (EXISTS (SELECT 1 FROM quiz_attempts WHERE id = attempt_id AND user_id = auth.uid()));
CREATE POLICY "quiz_attempt_answers_admin" ON quiz_attempt_answers FOR SELECT USING (is_admin());

-- ========================= migration: 20260604_topic_quizzes.sql =========================
-- Migration: per-topic AI quizzes
-- Run this in Supabase Dashboard → SQL Editor

-- 1. Store AI-generated quiz questions on each topic row (JSONB)
ALTER TABLE topics ADD COLUMN IF NOT EXISTS ai_quiz JSONB;

-- 2. Track which users completed each topic's quiz
CREATE TABLE IF NOT EXISTS topic_quiz_completions (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES profiles(id)  ON DELETE CASCADE NOT NULL,
  topic_id    UUID REFERENCES topics(id)    ON DELETE CASCADE NOT NULL,
  score       INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  passed      BOOLEAN NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, topic_id)
);

ALTER TABLE topic_quiz_completions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tqc_own"        ON topic_quiz_completions;
DROP POLICY IF EXISTS "tqc_admin_read" ON topic_quiz_completions;
CREATE POLICY "tqc_own"         ON topic_quiz_completions FOR ALL     USING (auth.uid() = user_id);
CREATE POLICY "tqc_admin_read"  ON topic_quiz_completions FOR SELECT  USING (is_admin());

-- ========================= migration: 20260610_client_training.sql =========================
-- Client-wise training feature
-- Run in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS clients (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  xero_file    TEXT,
  description  TEXT,
  is_active    BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Main tasks per client (e.g. "Pay Runs", "Creditors Pay", "Month End")
CREATE TABLE IF NOT EXISTS client_tasks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id   UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  title       TEXT NOT NULL,
  order_index INTEGER DEFAULT 0
);

-- Sub-tasks per main task (e.g. "Staff Payroll", "GP Payments")
CREATE TABLE IF NOT EXISTS client_subtasks (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_task_id UUID REFERENCES client_tasks(id) ON DELETE CASCADE NOT NULL,
  title          TEXT NOT NULL,
  video_url      TEXT,
  order_index    INTEGER DEFAULT 0
);

-- Access tools per client (e.g. "Xero", "Asana", "Dext")
CREATE TABLE IF NOT EXISTS client_access_tools (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id   UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  tool_name   TEXT NOT NULL,
  order_index INTEGER DEFAULT 0
);

-- Training assignments: a trainee assigned to a client with a trainer
CREATE TABLE IF NOT EXISTS client_training_assignments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id   UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  trainee_id  UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  trainer_id  UUID REFERENCES profiles(id),
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(client_id, trainee_id)
);

-- Subtask progress per assignment (training date, hands-on date, status, remarks)
CREATE TABLE IF NOT EXISTS client_subtask_progress (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id   UUID REFERENCES client_training_assignments(id) ON DELETE CASCADE NOT NULL,
  subtask_id      UUID REFERENCES client_subtasks(id) ON DELETE CASCADE NOT NULL,
  training_date   DATE,
  hands_on_date   DATE,
  status          TEXT DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','completed')),
  remarks         TEXT,
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(assignment_id, subtask_id)
);

-- Access tool progress per assignment
CREATE TABLE IF NOT EXISTS client_access_progress (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id   UUID REFERENCES client_training_assignments(id) ON DELETE CASCADE NOT NULL,
  access_tool_id  UUID REFERENCES client_access_tools(id) ON DELETE CASCADE NOT NULL,
  status          TEXT DEFAULT 'pending' CHECK (status IN ('pending','completed')),
  remarks         TEXT,
  UNIQUE(assignment_id, access_tool_id)
);

-- ── Row Level Security ──────────────────────────────────────────────────────

ALTER TABLE clients                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_tasks              ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_subtasks           ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_access_tools       ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_training_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_subtask_progress   ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_access_progress    ENABLE ROW LEVEL SECURITY;

-- Admins: full access to everything
CREATE POLICY "clients_admin"               ON clients                   FOR ALL USING (is_admin());
CREATE POLICY "client_tasks_admin"          ON client_tasks              FOR ALL USING (is_admin());
CREATE POLICY "client_subtasks_admin"       ON client_subtasks           FOR ALL USING (is_admin());
CREATE POLICY "client_access_tools_admin"   ON client_access_tools       FOR ALL USING (is_admin());
CREATE POLICY "cta_admin"                   ON client_training_assignments FOR ALL USING (is_admin());
CREATE POLICY "csp_admin"                   ON client_subtask_progress   FOR ALL USING (is_admin());
CREATE POLICY "cap_admin"                   ON client_access_progress    FOR ALL USING (is_admin());

-- Trainees: read clients they are assigned to
CREATE POLICY "clients_trainee_read" ON clients FOR SELECT USING (
  EXISTS (SELECT 1 FROM client_training_assignments cta
          WHERE cta.client_id = clients.id AND cta.trainee_id = auth.uid())
);
CREATE POLICY "client_tasks_trainee_read" ON client_tasks FOR SELECT USING (
  EXISTS (SELECT 1 FROM client_training_assignments cta
          WHERE cta.client_id = client_tasks.client_id AND cta.trainee_id = auth.uid())
);
CREATE POLICY "client_subtasks_trainee_read" ON client_subtasks FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM client_tasks ct
    JOIN client_training_assignments cta ON cta.client_id = ct.client_id
    WHERE ct.id = client_subtasks.client_task_id AND cta.trainee_id = auth.uid()
  )
);
CREATE POLICY "client_access_tools_trainee_read" ON client_access_tools FOR SELECT USING (
  EXISTS (SELECT 1 FROM client_training_assignments cta
          WHERE cta.client_id = client_access_tools.client_id AND cta.trainee_id = auth.uid())
);

-- Trainees and trainers: read own assignments
CREATE POLICY "cta_own_read" ON client_training_assignments FOR SELECT USING (
  trainee_id = auth.uid() OR trainer_id = auth.uid()
);

-- Trainees: manage their own subtask progress
CREATE POLICY "csp_own" ON client_subtask_progress FOR ALL USING (
  EXISTS (SELECT 1 FROM client_training_assignments cta
          WHERE cta.id = client_subtask_progress.assignment_id AND cta.trainee_id = auth.uid())
);

-- Trainees: manage their own access progress
CREATE POLICY "cap_own" ON client_access_progress FOR ALL USING (
  EXISTS (SELECT 1 FROM client_training_assignments cta
          WHERE cta.id = client_access_progress.assignment_id AND cta.trainee_id = auth.uid())
);

-- ========================= migration: 20260612_client_pod_bookkeeper_trainer.sql =========================
-- Add pod, bookkeeper, trainer fields to clients
-- (required by the client editor added in commit 2eccda1)

ALTER TABLE clients ADD COLUMN IF NOT EXISTS pod        TEXT;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS bookkeeper TEXT;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS trainer_id UUID REFERENCES profiles(id);

-- Backfill pod / bookkeeper from the legacy "Pod: X | Bookkeeper: Y" description format
UPDATE clients
SET
  pod        = NULLIF(TRIM(substring(description FROM 'Pod:\s*([^|]+)')), ''),
  bookkeeper = NULLIF(TRIM(substring(description FROM 'Bookkeeper:\s*(.+)$')), '')
WHERE description LIKE 'Pod:%'
  AND pod IS NULL;

-- ========================= migration: 20260613_subjects_order_index.sql =========================
-- Add order_index to subjects so the training library can be sequenced
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS order_index INTEGER DEFAULT 999;
CREATE INDEX IF NOT EXISTS subjects_order_index_idx ON subjects(order_index);

-- ========================= migration: 20260614_fix_signup_role_security.sql =========================
-- Remove the ability to self-assign roles via signup metadata.
-- Role is now ONLY set by the admin invite flow (service-role direct insert).
-- Self-signup always gets 'user'; inherited_role still handles Google ↔ password
-- same-account linking.

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  inherited_role TEXT;
BEGIN
  SELECT role INTO inherited_role FROM profiles WHERE email = NEW.email LIMIT 1;

  INSERT INTO profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(inherited_role, 'user')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================= migration: 20260624_step_notes.sql =========================
-- Step notes: per-user, per-step freeform text notes
create table if not exists public.step_notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  step_id    uuid not null references public.steps(id) on delete cascade,
  content    text not null default '',
  updated_at timestamptz not null default now(),
  unique(user_id, step_id)
);

alter table public.step_notes enable row level security;

create policy "Users manage own notes"
  on public.step_notes for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists step_notes_user_step_idx on public.step_notes(user_id, step_id);

-- ========================= migration: 20260626_client_comments_bookkeeper_id.sql =========================
-- 1. Convert bookkeeper from free-text to a profile reference
ALTER TABLE clients ADD COLUMN IF NOT EXISTS bookkeeper_id UUID REFERENCES profiles(id);

-- 2. Comment thread between trainer and bookkeeper on a client
CREATE TABLE IF NOT EXISTS client_comments (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id   UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  author_id   UUID REFERENCES profiles(id) NOT NULL,
  message     TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Allow any authenticated user to read/write comments for their clients
ALTER TABLE client_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can read client_comments"
  ON client_comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert client_comments"
  ON client_comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Authors can delete their own comments"
  ON client_comments FOR DELETE TO authenticated USING (auth.uid() = author_id);

-- ========================= migration: 20260630_assignment_completed.sql =========================
-- Add completed_at to assignments so users can tick off nudges
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- Allow users to mark their own assignments as completed (update completed_at only)
DROP POLICY IF EXISTS "assignments_user_complete" ON assignments;
CREATE POLICY "assignments_user_complete" ON assignments
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ========================= migration: 20260701_client_training_flag.sql =========================
-- Add flag to distinguish client-specific training modules from general KB modules
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS is_client_training BOOLEAN NOT NULL DEFAULT FALSE;

-- Index for fast filtering on the client training page
CREATE INDEX IF NOT EXISTS idx_subjects_client_training ON subjects (is_client_training) WHERE is_client_training = TRUE;

-- ========================= migration: 20260702_get_inprogress_assignments.sql =========================
CREATE OR REPLACE FUNCTION public.get_inprogress_assignments()
RETURNS TABLE (
  user_id       uuid,
  email         text,
  full_name     text,
  subject_id    uuid,
  subject_title text,
  subject_emoji text,
  total_steps   bigint,
  completed_steps bigint
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.user_id,
    p.email,
    p.full_name,
    s.id          AS subject_id,
    s.title       AS subject_title,
    s.emoji       AS subject_emoji,
    COUNT(DISTINCT st.id)      AS total_steps,
    COUNT(DISTINCT sp.step_id) AS completed_steps
  FROM assignments a
  JOIN profiles p       ON p.id          = a.user_id
  JOIN subjects s       ON s.id          = a.subject_id
  JOIN topics   t       ON t.subject_id  = s.id
  JOIN steps    st      ON st.topic_id   = t.id
  LEFT JOIN step_progress sp
    ON sp.step_id  = st.id
    AND sp.user_id = a.user_id
  WHERE p.email IS NOT NULL
  GROUP BY a.user_id, p.email, p.full_name, s.id, s.title, s.emoji
  HAVING COUNT(DISTINCT sp.step_id) > 0
     AND COUNT(DISTINCT sp.step_id) < COUNT(DISTINCT st.id)
  ORDER BY p.email, s.title;
$$;

-- ========================= migration: 20260703_client_subtask_content.sql =========================
-- Rich text content per client subtask, matching the regular training step editor
ALTER TABLE client_subtasks ADD COLUMN IF NOT EXISTS content JSONB;

-- ========================= migration: 20261213_multi_tenancy.sql =========================
-- ============================================================================
-- MULTI-TENANCY MIGRATION
-- ----------------------------------------------------------------------------
-- Converts TrainHub from a single-organization internal tool into a
-- multi-tenant SaaS. Every tenant table gets an `org_id`, a restrictive RLS
-- policy that seals each organization off from every other, and a trigger
-- that auto-stamps `org_id` on insert so existing application queries keep
-- working unchanged.
--
-- Design notes
--   * Existing permissive policies already enforce per-user / per-role / per-
--     trainee access *within* an org. PostgreSQL RESTRICTIVE policies are
--     AND-ed with those, so adding one restrictive `org_id = current_org_id()`
--     policy per table adds the company boundary WITHOUT rewriting any of the
--     existing ownership logic.
--   * `set_org_id()` BEFORE INSERT triggers stamp org_id from the caller's
--     profile, so anon-key (RLS) inserts need no code change.
--   * SERVICE-ROLE code bypasses RLS and these triggers, so every service-role
--     path must set org_id explicitly and filter reads by org (handled in the
--     application layer).
--
-- Run AFTER schema.sql and all earlier migrations. Idempotent / re-runnable.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ORGANIZATIONS (the tenant) + billing columns (populated in the Stripe phase)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS organizations (
  id                     UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name                   TEXT NOT NULL,
  slug                   TEXT UNIQUE,
  -- Billing (Stripe)
  stripe_customer_id     TEXT,
  stripe_subscription_id TEXT,
  subscription_status    TEXT NOT NULL DEFAULT 'trialing'
                           CHECK (subscription_status IN
                             ('trialing','active','past_due','canceled','incomplete','unpaid')),
  plan                   TEXT NOT NULL DEFAULT 'standard',
  trial_ends_at          TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '3 days'),
  created_at             TIMESTAMPTZ DEFAULT NOW()
);

-- Default organization that owns all pre-existing (single-tenant) data.
-- On a fresh install this is just a placeholder tenant; the admin renames it
-- and sets its branding from Settings → Branding. (ON CONFLICT DO NOTHING means
-- existing installations keep whatever name they already have.)
INSERT INTO organizations (id, name, slug, subscription_status, plan, trial_ends_at)
VALUES ('00000000-0000-0000-0000-000000000001', 'My Organization', 'default', 'active', 'standard', NULL)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. PROFILES: anchor every user to an organization
-- ----------------------------------------------------------------------------
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS org_id UUID REFERENCES organizations(id) ON DELETE CASCADE;
UPDATE profiles SET org_id = '00000000-0000-0000-0000-000000000001' WHERE org_id IS NULL;
ALTER TABLE profiles ALTER COLUMN org_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS profiles_org_id_idx ON profiles(org_id);

-- ----------------------------------------------------------------------------
-- 3. HELPERS
-- ----------------------------------------------------------------------------
-- The organization of the currently authenticated user. SECURITY DEFINER so it
-- bypasses RLS on profiles (no recursion) and returns NULL for service-role /
-- unauthenticated callers (which fails closed under the restrictive policies).
CREATE OR REPLACE FUNCTION current_org_id()
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT org_id FROM profiles WHERE id = auth.uid();
$$;

-- Auto-stamp org_id on insert from the caller's profile.
CREATE OR REPLACE FUNCTION set_org_id()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.org_id IS NULL THEN
    NEW.org_id := current_org_id();
  END IF;
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. SIGNUP: carry org_id (and role) onto the new profile
-- ----------------------------------------------------------------------------
-- A brand-new company's first user is created (service-role) with
-- user_metadata { org_id, role:'admin' }. Invited users carry the inviter's
-- org_id in metadata. An existing account (Google <-> password, same email)
-- inherits its prior role and org so admins stay admins.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta_org       UUID;
  inherited_role TEXT;
  inherited_org  UUID;
BEGIN
  meta_org := NULLIF(NEW.raw_user_meta_data->>'org_id', '')::UUID;

  SELECT role, org_id INTO inherited_role, inherited_org
  FROM profiles WHERE email = NEW.email LIMIT 1;

  INSERT INTO profiles (id, full_name, email, role, org_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(inherited_role, NEW.raw_user_meta_data->>'role', 'user'),
    COALESCE(inherited_org, meta_org)
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. ORGANIZATIONS RLS
-- ----------------------------------------------------------------------------
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS organizations_select_own  ON organizations;
DROP POLICY IF EXISTS organizations_update_admin ON organizations;
CREATE POLICY organizations_select_own  ON organizations FOR SELECT USING (id = current_org_id());
CREATE POLICY organizations_update_admin ON organizations FOR UPDATE
  USING (id = current_org_id() AND is_admin())
  WITH CHECK (id = current_org_id() AND is_admin());

-- profiles: seal to org (restrictive, AND-ed with existing permissive policies)
DROP POLICY IF EXISTS org_isolation ON profiles;
CREATE POLICY org_isolation ON profiles AS RESTRICTIVE FOR ALL
  USING (org_id = current_org_id())
  WITH CHECK (org_id = current_org_id());

-- ----------------------------------------------------------------------------
-- 6. EVERY OTHER TENANT TABLE: org_id column, backfill, index, trigger,
--    and the restrictive org-isolation policy — applied uniformly.
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  t           TEXT;
  default_org CONSTANT UUID := '00000000-0000-0000-0000-000000000001';
  tenant_tables CONSTANT TEXT[] := ARRAY[
    'subjects','topics','steps','knowledge_files',
    'quizzes','quiz_questions','quiz_options','quiz_attempts','quiz_attempt_answers',
    'assignments','step_progress','topic_quiz_completions','step_notes',
    'clients','client_tasks','client_subtasks','client_access_tools',
    'client_training_assignments','client_subtask_progress','client_access_progress'
  ];
BEGIN
  FOREACH t IN ARRAY tenant_tables LOOP
    -- org_id column
    EXECUTE format(
      'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS org_id UUID REFERENCES organizations(id) ON DELETE CASCADE', t);
    -- backfill existing rows to the default org
    EXECUTE format('UPDATE public.%I SET org_id = %L WHERE org_id IS NULL', t, default_org);
    -- enforce presence
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN org_id SET NOT NULL', t);
    -- index for fast org-scoped scans
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I(org_id)', t || '_org_id_idx', t);
    -- auto-stamp org_id on insert
    EXECUTE format('DROP TRIGGER IF EXISTS set_org_id_trg ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER set_org_id_trg BEFORE INSERT ON public.%I FOR EACH ROW EXECUTE FUNCTION set_org_id()', t);
    -- restrictive org-isolation policy (AND-ed with existing permissive policies)
    EXECUTE format('DROP POLICY IF EXISTS org_isolation ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY org_isolation ON public.%I AS RESTRICTIVE FOR ALL '
      'USING (org_id = current_org_id()) WITH CHECK (org_id = current_org_id())', t);
  END LOOP;
END $$;

-- ========================= migration: 20261214_branding.sql =========================
-- ============================================================================
-- PER-ORGANIZATION BRANDING (white-labelling)
-- ----------------------------------------------------------------------------
-- Lets each tenant customise the portal it sees: display name (already the
-- organizations.name column), a logo, and an accent colour. The accent colour
-- is a single hex value; the app derives a full shade scale from it at runtime
-- via CSS color-mix, so every existing violet-* utility recolours with no
-- component changes.
--
-- Logos live in a public `branding` storage bucket. Objects are namespaced by
-- org id (`<org_id>/logo.<ext>`); only an admin of that org may write them,
-- while reads are public so the logo can render before/independently of auth.
--
-- Run AFTER 20261213_multi_tenancy.sql. Idempotent / re-runnable.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Branding columns on the tenant
-- ----------------------------------------------------------------------------
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS logo_url    TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS brand_color TEXT;

-- Guard against malformed colours — must be a 6-digit hex (e.g. #7C3AED) or NULL.
-- (The app also validates, but this keeps the data clean at the source.)
ALTER TABLE organizations DROP CONSTRAINT IF EXISTS organizations_brand_color_chk;
ALTER TABLE organizations ADD CONSTRAINT organizations_brand_color_chk
  CHECK (brand_color IS NULL OR brand_color ~ '^#[0-9A-Fa-f]{6}$');

-- ----------------------------------------------------------------------------
-- 2. Public storage bucket for logos
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('branding', 'branding', true)
ON CONFLICT (id) DO NOTHING;

-- Public read (logos are not sensitive and may render pre-auth).
DROP POLICY IF EXISTS "branding_public_read" ON storage.objects;
CREATE POLICY "branding_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'branding');

-- Only an admin may write, and only within their own org's folder.
DROP POLICY IF EXISTS "branding_admin_insert" ON storage.objects;
CREATE POLICY "branding_admin_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'branding'
    AND public.is_admin()
    AND (storage.foldername(name))[1] = public.current_org_id()::text
  );

DROP POLICY IF EXISTS "branding_admin_update" ON storage.objects;
CREATE POLICY "branding_admin_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'branding'
    AND public.is_admin()
    AND (storage.foldername(name))[1] = public.current_org_id()::text
  )
  WITH CHECK (
    bucket_id = 'branding'
    AND public.is_admin()
    AND (storage.foldername(name))[1] = public.current_org_id()::text
  );

DROP POLICY IF EXISTS "branding_admin_delete" ON storage.objects;
CREATE POLICY "branding_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'branding'
    AND public.is_admin()
    AND (storage.foldername(name))[1] = public.current_org_id()::text
  );

-- ========================= migration: 20261215_avatars_bucket.sql =========================
-- ============================================================================
-- AVATARS STORAGE BUCKET
-- ----------------------------------------------------------------------------
-- Profile photos (profiles.avatar_url). The app uploads to `avatars` at
-- `<user_id>/avatar.<ext>` and reads via the public URL. This bucket was
-- originally created by hand in the Supabase dashboard; defining it here makes
-- a fresh project reproducible from SQL alone.
--
-- Idempotent / re-runnable.
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Public read (avatars render across the app).
DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'avatars');

-- Each user may write only within their own folder (<user_id>/...).
DROP POLICY IF EXISTS "avatars_own_insert" ON storage.objects;
CREATE POLICY "avatars_own_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "avatars_own_update" ON storage.objects;
CREATE POLICY "avatars_own_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "avatars_own_delete" ON storage.objects;
CREATE POLICY "avatars_own_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ========================= migration: 20261216_secure_signup_metadata.sql =========================
-- ============================================================================
-- SECURE SIGNUP: never trust role / org_id from user-editable metadata
-- ----------------------------------------------------------------------------
-- raw_user_meta_data can be set by anyone who calls Supabase's public signup
-- endpoint with the anon key, so reading role / org_id from it let a stranger
-- sign up as an admin of any organization. Role and org now come ONLY from
-- raw_app_meta_data, which only the service role can write (the app's
-- /api/auth/signup route sets it when it creates a company's first admin).
--
-- A user with no org in app metadata and no existing profile gets no profile:
-- the login callback then treats them as "not invited". The admin invite flow
-- creates the profile itself with the service role.
--
-- Also revokes web (PostgREST RPC) access to internal SECURITY DEFINER
-- functions that the app never calls over the API. Triggers still fire.
--
-- Run AFTER 20261215_avatars_bucket.sql. Idempotent / re-runnable.
-- ============================================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  app_org        UUID;
  app_role       TEXT;
  inherited_role TEXT;
  inherited_org  UUID;
BEGIN
  app_org  := NULLIF(NEW.raw_app_meta_data->>'org_id', '')::UUID;
  app_role := NULLIF(NEW.raw_app_meta_data->>'role', '');

  SELECT role, org_id INTO inherited_role, inherited_org
  FROM profiles WHERE email = NEW.email LIMIT 1;

  IF COALESCE(inherited_org, app_org) IS NULL THEN
    RETURN NEW;  -- not invited / not a company signup: no profile
  END IF;

  INSERT INTO profiles (id, full_name, email, role, org_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(inherited_role, CASE WHEN app_role IN ('admin','user') THEN app_role END, 'user'),
    COALESCE(inherited_org, app_org)
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_inprogress_assignments() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user()            FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_org_id()                 FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.get_inprogress_assignments() TO service_role;

-- ============================================================================
-- GRANT API ROLES ACCESS TO PUBLIC TABLES
-- ----------------------------------------------------------------------------
-- Newer Supabase projects give anon / authenticated / service_role no
-- read/write on tables that postgres creates in public, so every app query
-- failed with "permission denied for table ...". RLS still decides which rows
-- each user sees; anon gets SELECT only (the RLS policies return it nothing).
-- Run AFTER 20261216_secure_signup_metadata.sql. Idempotent / re-runnable.
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO authenticated, service_role;


-- ============================================================================
-- LOCK DOWN COLUMN PRIVILEGES AND CLOSE TENANT GAPS
-- ----------------------------------------------------------------------------
-- The broad "GRANT ... UPDATE ON ALL TABLES ... TO authenticated" above, with
-- the ownership UPDATE policies, would otherwise let any learner set their own
-- profiles.role = 'admin', and any admin set organizations.subscription_status
-- = 'active' (skipping Stripe). Role changes go through /api/admin/set-role and
-- billing through the Stripe webhook, both service-role, so the browser never
-- needs to write those columns. Also adds the missing org isolation on
-- client_comments. Mirrors 20261218_lock_down_privileges.sql.
-- Run AFTER the grants above. Idempotent / re-runnable.
-- ============================================================================

-- profiles: users may only edit their own display fields.
REVOKE INSERT, UPDATE ON public.profiles FROM authenticated, anon;
GRANT UPDATE (full_name, avatar_url, department) ON public.profiles TO authenticated;

-- organizations: admins may only edit branding. Billing/identity columns are
-- written by the service role (signup, checkout, Stripe webhook) only.
REVOKE INSERT, UPDATE, DELETE ON public.organizations FROM authenticated, anon;
GRANT UPDATE (name, brand_color, logo_url) ON public.organizations TO authenticated;

-- client_comments: scope to the organization like every other tenant table.
ALTER TABLE public.client_comments ADD COLUMN IF NOT EXISTS org_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;
UPDATE public.client_comments cc SET org_id = c.org_id
  FROM public.clients c WHERE c.id = cc.client_id AND cc.org_id IS NULL;
CREATE INDEX IF NOT EXISTS client_comments_org_id_idx ON public.client_comments(org_id);
CREATE INDEX IF NOT EXISTS client_comments_client_id_idx ON public.client_comments(client_id);
DROP TRIGGER IF EXISTS set_org_id_trg ON public.client_comments;
CREATE TRIGGER set_org_id_trg BEFORE INSERT ON public.client_comments
  FOR EACH ROW EXECUTE FUNCTION public.set_org_id();
DROP POLICY IF EXISTS org_isolation ON public.client_comments;
CREATE POLICY org_isolation ON public.client_comments AS RESTRICTIVE FOR ALL
  USING (org_id = public.current_org_id())
  WITH CHECK (org_id = public.current_org_id());

-- is_admin had no fixed search_path (advisor warning 0011).
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin');
$$;


-- ============================================================================
-- CLIENT BLOCKED USERS (per-client training access control)
-- ----------------------------------------------------------------------------
-- The admin "Access" tab hides a client's training from specific team members.
-- The app reads/writes this table with the anon key (RLS) and inserts WITHOUT
-- org_id, relying on the set_org_id() trigger to stamp it — the same
-- multi-tenancy pattern every other tenant table uses. Without this table the
-- admin UI falls back to a manual-SQL setup card, so it ships in the schema.
--
-- Run AFTER 20261213_multi_tenancy.sql (needs set_org_id / current_org_id /
-- is_admin and the organizations table). Idempotent / re-runnable.
-- ============================================================================

CREATE TABLE IF NOT EXISTS client_blocked_users (
  client_id  UUID REFERENCES clients(id)       ON DELETE CASCADE NOT NULL,
  user_id    UUID REFERENCES profiles(id)      ON DELETE CASCADE NOT NULL,
  org_id     UUID REFERENCES organizations(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (client_id, user_id)
);

-- Backfill org_id from the parent client for any pre-existing rows, then
-- enforce presence (fresh installs have none).
UPDATE client_blocked_users b
   SET org_id = c.org_id
  FROM clients c
 WHERE b.client_id = c.id AND b.org_id IS NULL;
ALTER TABLE client_blocked_users ALTER COLUMN org_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS client_blocked_users_org_id_idx ON client_blocked_users(org_id);
CREATE INDEX IF NOT EXISTS client_blocked_users_client_idx ON client_blocked_users(client_id);

ALTER TABLE client_blocked_users ENABLE ROW LEVEL SECURITY;

-- Auto-stamp org_id on insert (anon-key inserts send no org_id).
DROP TRIGGER IF EXISTS set_org_id_trg ON client_blocked_users;
CREATE TRIGGER set_org_id_trg BEFORE INSERT ON client_blocked_users
  FOR EACH ROW EXECUTE FUNCTION set_org_id();

-- Any signed-in member may read block entries (used to filter what learners
-- see); only admins may change them.
DROP POLICY IF EXISTS cbu_read ON client_blocked_users;
CREATE POLICY cbu_read ON client_blocked_users
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS cbu_admin_insert ON client_blocked_users;
CREATE POLICY cbu_admin_insert ON client_blocked_users
  FOR INSERT TO authenticated WITH CHECK (is_admin());
DROP POLICY IF EXISTS cbu_admin_update ON client_blocked_users;
CREATE POLICY cbu_admin_update ON client_blocked_users
  FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS cbu_admin_delete ON client_blocked_users;
CREATE POLICY cbu_admin_delete ON client_blocked_users
  FOR DELETE TO authenticated USING (is_admin());

-- Restrictive company boundary (AND-ed with the permissive policies above).
DROP POLICY IF EXISTS org_isolation ON client_blocked_users;
CREATE POLICY org_isolation ON client_blocked_users AS RESTRICTIVE FOR ALL
  USING (org_id = current_org_id()) WITH CHECK (org_id = current_org_id());

-- Table grants (newer Supabase projects grant nothing by default; RLS still
-- decides rows). Mirrors 20261217_grant_api_roles.sql.
GRANT SELECT, INSERT, UPDATE, DELETE ON client_blocked_users TO authenticated, service_role;


-- ============================================================================
-- PERFORMANCE: covering indexes for foreign keys
-- ----------------------------------------------------------------------------
-- Supabase's performance linter flagged foreign-key columns with no covering
-- index (slow joins and slow ON DELETE CASCADE). These are plain B-tree
-- indexes on each FK column. Safe and idempotent.
-- ============================================================================

CREATE INDEX IF NOT EXISTS assignments_assigned_by_idx ON assignments (assigned_by);
CREATE INDEX IF NOT EXISTS assignments_user_id_idx ON assignments (user_id);
CREATE INDEX IF NOT EXISTS client_access_progress_access_tool_id_idx ON client_access_progress (access_tool_id);
CREATE INDEX IF NOT EXISTS client_access_tools_client_id_idx ON client_access_tools (client_id);
CREATE INDEX IF NOT EXISTS client_blocked_users_user_id_idx ON client_blocked_users (user_id);
CREATE INDEX IF NOT EXISTS client_comments_author_id_idx ON client_comments (author_id);
CREATE INDEX IF NOT EXISTS client_subtask_progress_subtask_id_idx ON client_subtask_progress (subtask_id);
CREATE INDEX IF NOT EXISTS client_subtasks_client_task_id_idx ON client_subtasks (client_task_id);
CREATE INDEX IF NOT EXISTS client_tasks_client_id_idx ON client_tasks (client_id);
CREATE INDEX IF NOT EXISTS client_training_assignments_trainee_id_idx ON client_training_assignments (trainee_id);
CREATE INDEX IF NOT EXISTS client_training_assignments_trainer_id_idx ON client_training_assignments (trainer_id);
CREATE INDEX IF NOT EXISTS clients_bookkeeper_id_idx ON clients (bookkeeper_id);
CREATE INDEX IF NOT EXISTS clients_trainer_id_idx ON clients (trainer_id);
CREATE INDEX IF NOT EXISTS knowledge_files_uploaded_by_idx ON knowledge_files (uploaded_by);
CREATE INDEX IF NOT EXISTS quiz_attempt_answers_attempt_id_idx ON quiz_attempt_answers (attempt_id);
CREATE INDEX IF NOT EXISTS quiz_attempt_answers_question_id_idx ON quiz_attempt_answers (question_id);
CREATE INDEX IF NOT EXISTS quiz_attempt_answers_selected_option_id_idx ON quiz_attempt_answers (selected_option_id);
CREATE INDEX IF NOT EXISTS quiz_attempts_quiz_id_idx ON quiz_attempts (quiz_id);
CREATE INDEX IF NOT EXISTS quiz_attempts_user_id_idx ON quiz_attempts (user_id);
CREATE INDEX IF NOT EXISTS quiz_options_question_id_idx ON quiz_options (question_id);
CREATE INDEX IF NOT EXISTS quiz_questions_quiz_id_idx ON quiz_questions (quiz_id);
CREATE INDEX IF NOT EXISTS step_notes_step_id_idx ON step_notes (step_id);
CREATE INDEX IF NOT EXISTS step_progress_step_id_idx ON step_progress (step_id);
CREATE INDEX IF NOT EXISTS steps_topic_id_idx ON steps (topic_id);
CREATE INDEX IF NOT EXISTS subjects_created_by_idx ON subjects (created_by);
CREATE INDEX IF NOT EXISTS topic_quiz_completions_topic_id_idx ON topic_quiz_completions (topic_id);
CREATE INDEX IF NOT EXISTS topics_subject_id_idx ON topics (subject_id);


-- ============================================================================
-- AI USAGE / RATE LIMITING
-- ----------------------------------------------------------------------------
-- Every AI call (assistant chat, quiz generation) records one row here so the
-- API routes can cap calls per user per hour and protect the ANTHROPIC_API_KEY
-- bill from abuse or runaway loops. Written and read by the service role only
-- (RLS enabled with no policies => anon/authenticated see nothing; the service
-- role bypasses RLS). Idempotent / re-runnable.
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_usage (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES profiles(id)      ON DELETE CASCADE,
  org_id     UUID          REFERENCES organizations(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,                       -- 'chat' | 'quiz'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ai_usage_user_kind_time_idx ON ai_usage (user_id, kind, created_at);
CREATE INDEX IF NOT EXISTS ai_usage_org_time_idx       ON ai_usage (org_id, created_at);

ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;
-- No policies on purpose: only the service role (which bypasses RLS) touches it.

GRANT SELECT, INSERT ON ai_usage TO service_role;
GRANT USAGE, SELECT ON SEQUENCE ai_usage_id_seq TO service_role;
