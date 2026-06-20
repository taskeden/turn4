CREATE TABLE `result_claims` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`userId` int NOT NULL,
	`trackId` int NOT NULL,
	`sourceDriverId` int,
	`claimName` varchar(160),
	`claimCarNumber` varchar(8),
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `result_claims_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `drivers` ADD `autoCreated` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `tracks` ADD `autoTrustClaims` boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX `result_claims_track_idx` ON `result_claims` (`trackId`,`status`);--> statement-breakpoint
CREATE INDEX `result_claims_user_idx` ON `result_claims` (`userId`);