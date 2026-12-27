CREATE TABLE `game_rooms` (
  `code` text PRIMARY KEY NOT NULL,
  `revision` integer NOT NULL,
  `expires` integer NOT NULL,
  `payload` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rooms_by_expiry` ON `game_rooms` (`expires`);
