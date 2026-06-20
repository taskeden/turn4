CREATE TABLE `activity` (
	`id` int AUTO_INCREMENT NOT NULL,
	`type` enum('result','trophy','badge','event','join') NOT NULL,
	`actorDriverId` int,
	`trackId` int,
	`title` varchar(240) NOT NULL,
	`body` varchar(400),
	`link` varchar(300),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `activity_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('result_posted','trophy_earned','badge_earned','new_follower','race_night','live_results') NOT NULL,
	`title` varchar(200) NOT NULL,
	`body` varchar(400),
	`link` varchar(300),
	`read` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rsvps` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`userId` int NOT NULL,
	`driverId` int,
	`status` enum('racing','interested') NOT NULL DEFAULT 'racing',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `rsvps_id` PRIMARY KEY(`id`),
	CONSTRAINT `rsvps_uniq` UNIQUE(`eventId`,`userId`)
);
--> statement-breakpoint
ALTER TABLE `tracks` ADD `ownerEmail` varchar(320);--> statement-breakpoint
CREATE INDEX `activity_created_idx` ON `activity` (`createdAt`);--> statement-breakpoint
CREATE INDEX `notifications_user_idx` ON `notifications` (`userId`,`read`);--> statement-breakpoint
CREATE INDEX `notifications_created_idx` ON `notifications` (`createdAt`);--> statement-breakpoint
CREATE INDEX `rsvps_event_idx` ON `rsvps` (`eventId`);--> statement-breakpoint
CREATE INDEX `tracks_owner_email_idx` ON `tracks` (`ownerEmail`);