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
