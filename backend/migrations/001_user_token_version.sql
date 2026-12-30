-- Revokes all existing JWT access tokens after a password change or reset.
-- Apply this migration to each Neon database BEFORE deploying the matching backend code.
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;
