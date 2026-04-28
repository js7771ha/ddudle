-- AlterTable
ALTER TABLE `BoardPolicy`
    ADD COLUMN `boardTopAd` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `boardListMiddleAd` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `postTopAd` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `postBottomAd` BOOLEAN NOT NULL DEFAULT false;

-- BackfillData
UPDATE `BoardPolicy`
SET
    `boardTopAd` = `showTopAd`,
    `boardListMiddleAd` = `showListMiddleAd`,
    `postTopAd` = false,
    `postBottomAd` = `showBottomAd`;

-- DropLegacyColumns
ALTER TABLE `BoardPolicy`
    DROP COLUMN `showTopAd`,
    DROP COLUMN `showListMiddleAd`,
    DROP COLUMN `showBottomAd`;
