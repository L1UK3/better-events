ALTER TABLE `players` ADD `pokedataGuid` text;--> statement-breakpoint
CREATE UNIQUE INDEX `players_season_pokedataGuid_idx` ON `players` (`season`,`pokedataGuid`);