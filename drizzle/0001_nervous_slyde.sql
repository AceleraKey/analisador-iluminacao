CREATE TABLE `analyses` (
	`id` varchar(64) NOT NULL,
	`userId` varchar(64) NOT NULL,
	`fileName` text NOT NULL,
	`fileUrl` text NOT NULL,
	`status` enum('processing','completed','failed') NOT NULL DEFAULT 'processing',
	`processedImageUrl` text,
	`ocrText` text,
	`analysisData` text,
	`errorMessage` text,
	`createdAt` timestamp DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `analyses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `circuits` (
	`id` varchar(64) NOT NULL,
	`analysisId` varchar(64) NOT NULL,
	`environmentId` varchar(64),
	`code` text NOT NULL,
	`type` text,
	`switchId` varchar(64),
	`coordinates` text,
	`createdAt` timestamp DEFAULT (now()),
	CONSTRAINT `circuits_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `environments` (
	`id` varchar(64) NOT NULL,
	`analysisId` varchar(64) NOT NULL,
	`name` text NOT NULL,
	`area` text,
	`circuitCount` varchar(10) DEFAULT '0',
	`switchCount` varchar(10) DEFAULT '0',
	`circuits` text,
	`coordinates` text,
	`createdAt` timestamp DEFAULT (now()),
	CONSTRAINT `environments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `switches` (
	`id` varchar(64) NOT NULL,
	`analysisId` varchar(64) NOT NULL,
	`code` text,
	`type` text,
	`coordinates` text,
	`createdAt` timestamp DEFAULT (now()),
	CONSTRAINT `switches_id` PRIMARY KEY(`id`)
);
