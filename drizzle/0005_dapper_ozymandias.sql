CREATE TABLE `track_members` (
	`id` int AUTO_INCREMENT NOT NULL,
	`trackId` int NOT NULL,
	`userId` int,
	`inviteEmail` varchar(320),
	`role` enum('owner','promoter','staff') NOT NULL DEFAULT 'promoter',
	`status` enum('active','pending') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `track_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `track_members_uniq_user` UNIQUE(`trackId`,`userId`)
);
--> statement-breakpoint
CREATE INDEX `track_members_track_idx` ON `track_members` (`trackId`);--> statement-breakpoint
CREATE INDEX `track_members_user_idx` ON `track_members` (`userId`);--> statement-breakpoint
CREATE INDEX `track_members_email_idx` ON `track_members` (`inviteEmail`);