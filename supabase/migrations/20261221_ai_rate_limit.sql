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
