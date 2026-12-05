DROP INDEX `players_season_pokedataGuid_idx`;--> statement-breakpoint
CREATE UNIQUE INDEX `players_season_name_idx` ON `players` (`season`,`name`);--> statement-breakpoint
ALTER TABLE `players` DROP COLUMN `pokedataGuid`;