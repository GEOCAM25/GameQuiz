CREATE TABLE IF NOT EXISTS `game_profiles` (
  `id` text PRIMARY KEY NOT NULL,
  `auth_hash` text NOT NULL,
  `revision` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `payload` text NOT NULL
);
