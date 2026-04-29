-- Extend Board to a 3-depth tree while preserving existing rows as top-level nodes.
ALTER TABLE `Board`
    DROP INDEX `Board_slug_key`,
    ADD COLUMN `depth` INTEGER NULL,
    ADD COLUMN `parentId` BIGINT NULL,
    ADD COLUMN `pathSlug` VARCHAR(191) NULL;

-- Backfill existing boards as 1-depth roots before enforcing constraints.
UPDATE `Board`
SET
    `depth` = 1,
    `parentId` = NULL,
    `pathSlug` = `slug`;

ALTER TABLE `Board`
    MODIFY `depth` INTEGER NOT NULL,
    MODIFY `pathSlug` VARCHAR(191) NOT NULL,
    ADD UNIQUE INDEX `Board_pathSlug_key`(`pathSlug`),
    ADD UNIQUE INDEX `Board_depth_parentId_slug_key`(`depth`, `parentId`, `slug`),
    ADD CONSTRAINT `Board_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `Board`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
