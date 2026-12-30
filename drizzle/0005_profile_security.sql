CREATE TABLE IF NOT EXISTS game_profile_security (profile_id TEXT PRIMARY KEY NOT NULL, salt TEXT NOT NULL, client_salt TEXT NOT NULL, password_hash TEXT NOT NULL, iterations INTEGER NOT NULL, generation TEXT NOT NULL, changed_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS game_profile_sessions (token_hash TEXT PRIMARY KEY NOT NULL, profile_id TEXT NOT NULL, generation TEXT NOT NULL, expires_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS game_profile_sessions_owner ON game_profile_sessions(profile_id,expires_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS game_profile_attempts (bucket TEXT PRIMARY KEY NOT NULL, count INTEGER NOT NULL, expires_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS game_profile_attempts_expiry ON game_profile_attempts(expires_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS game_profile_challenge_key (id INTEGER PRIMARY KEY CHECK(id=1), secret TEXT NOT NULL);
