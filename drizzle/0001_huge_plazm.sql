CREATE TABLE `comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`postId` int NOT NULL,
	`userId` int NOT NULL,
	`body` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `custom_trophies` (
	`id` int AUTO_INCREMENT NOT NULL,
	`trackId` int NOT NULL,
	`createdByUserId` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` varchar(300),
	`tier` enum('gold','silver','bronze','special') NOT NULL DEFAULT 'gold',
	`color` varchar(16) NOT NULL DEFAULT '#FFC21A',
	`icon` enum('trophy','flag','star','medal','crown','bolt','wheel','fire') NOT NULL DEFAULT 'trophy',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `custom_trophies_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `driver_badges` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`badgeKey` enum('first_win','feature_winner','backyard_champ','podium_streak','fast_lap','rookie_of_the_year') NOT NULL,
	`tier` enum('gold','silver','bronze','special') NOT NULL DEFAULT 'gold',
	`awardedByUserId` int,
	`note` varchar(240),
	`earnedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `driver_badges_id` PRIMARY KEY(`id`),
	CONSTRAINT `driver_badges_uniq` UNIQUE(`driverId`,`badgeKey`)
);
--> statement-breakpoint
CREATE TABLE `driver_photos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`imageKey` varchar(255) NOT NULL,
	`caption` varchar(240),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `driver_photos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `drivers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(160) NOT NULL,
	`slug` varchar(180) NOT NULL,
	`carNumber` varchar(8),
	`hometown` varchar(160),
	`homeTrackId` int,
	`bio` text,
	`avatarKey` varchar(255),
	`coverKey` varchar(255),
	`accentColor` varchar(16) DEFAULT '#FF5A1F',
	`wins` int NOT NULL DEFAULT 0,
	`podiums` int NOT NULL DEFAULT 0,
	`starts` int NOT NULL DEFAULT 0,
	`points` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `drivers_id` PRIMARY KEY(`id`),
	CONSTRAINT `drivers_userId_unique` UNIQUE(`userId`),
	CONSTRAINT `drivers_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`trackId` int NOT NULL,
	`createdByUserId` int NOT NULL,
	`name` varchar(180) NOT NULL,
	`startsAt` timestamp NOT NULL,
	`classes` text,
	`entryDetails` text,
	`status` enum('scheduled','live','completed','cancelled') NOT NULL DEFAULT 'scheduled',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `follows` (
	`id` int AUTO_INCREMENT NOT NULL,
	`followerUserId` int NOT NULL,
	`targetType` enum('driver','track') NOT NULL,
	`targetId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `follows_id` PRIMARY KEY(`id`),
	CONSTRAINT `follows_uniq` UNIQUE(`followerUserId`,`targetType`,`targetId`)
);
--> statement-breakpoint
CREATE TABLE `posts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`authorUserId` int NOT NULL,
	`body` text,
	`imageKey` varchar(255),
	`trackId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `posts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `race_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`name` varchar(160) NOT NULL,
	`classLabel` varchar(120),
	`sessionType` enum('practice','qualifying','heat','feature','other') NOT NULL DEFAULT 'feature',
	`status` enum('scheduled','live','official') NOT NULL DEFAULT 'scheduled',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `race_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`postId` int NOT NULL,
	`userId` int NOT NULL,
	`type` enum('checkered','trophy','fire') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reactions_id` PRIMARY KEY(`id`),
	CONSTRAINT `reactions_uniq` UNIQUE(`postId`,`userId`,`type`)
);
--> statement-breakpoint
CREATE TABLE `results` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` int NOT NULL,
	`driverId` int,
	`driverName` varchar(160),
	`carNumber` varchar(8),
	`finishPos` int,
	`laps` int,
	`points` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `results_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tracks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerUserId` int,
	`name` varchar(160) NOT NULL,
	`slug` varchar(180) NOT NULL,
	`city` varchar(120),
	`state` varchar(60),
	`trackType` enum('dirt_oval','asphalt','road_course','backyard','other') NOT NULL DEFAULT 'dirt_oval',
	`surface` varchar(60),
	`description` text,
	`bannerKey` varchar(255),
	`logoKey` varchar(255),
	`claimed` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tracks_id` PRIMARY KEY(`id`),
	CONSTRAINT `tracks_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `trophy_awards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`trophyId` int NOT NULL,
	`driverId` int NOT NULL,
	`eventId` int,
	`awardedByUserId` int NOT NULL,
	`note` varchar(240),
	`awardedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `trophy_awards_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `turn4Role` enum('driver','track_owner','fan');--> statement-breakpoint
ALTER TABLE `users` ADD `displayName` varchar(120);--> statement-breakpoint
ALTER TABLE `users` ADD `avatarKey` varchar(255);--> statement-breakpoint
ALTER TABLE `users` ADD `onboarded` boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX `comments_post_idx` ON `comments` (`postId`);--> statement-breakpoint
CREATE INDEX `custom_trophies_track_idx` ON `custom_trophies` (`trackId`);--> statement-breakpoint
CREATE INDEX `driver_badges_driver_idx` ON `driver_badges` (`driverId`);--> statement-breakpoint
CREATE INDEX `driver_photos_driver_idx` ON `driver_photos` (`driverId`);--> statement-breakpoint
CREATE INDEX `drivers_home_track_idx` ON `drivers` (`homeTrackId`);--> statement-breakpoint
CREATE INDEX `events_track_idx` ON `events` (`trackId`);--> statement-breakpoint
CREATE INDEX `events_starts_idx` ON `events` (`startsAt`);--> statement-breakpoint
CREATE INDEX `follows_target_idx` ON `follows` (`targetType`,`targetId`);--> statement-breakpoint
CREATE INDEX `posts_created_idx` ON `posts` (`createdAt`);--> statement-breakpoint
CREATE INDEX `posts_author_idx` ON `posts` (`authorUserId`);--> statement-breakpoint
CREATE INDEX `race_sessions_event_idx` ON `race_sessions` (`eventId`);--> statement-breakpoint
CREATE INDEX `reactions_post_idx` ON `reactions` (`postId`);--> statement-breakpoint
CREATE INDEX `results_session_idx` ON `results` (`sessionId`);--> statement-breakpoint
CREATE INDEX `results_driver_idx` ON `results` (`driverId`);--> statement-breakpoint
CREATE INDEX `tracks_owner_idx` ON `tracks` (`ownerUserId`);--> statement-breakpoint
CREATE INDEX `trophy_awards_driver_idx` ON `trophy_awards` (`driverId`);--> statement-breakpoint
CREATE INDEX `trophy_awards_trophy_idx` ON `trophy_awards` (`trophyId`);