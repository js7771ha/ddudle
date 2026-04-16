-- AlterTable
ALTER TABLE `Post`
    ADD COLUMN `imageObjectKeys` JSON NULL;

-- AlterTable
ALTER TABLE `Comment`
    ADD COLUMN `imageObjectKeys` JSON NULL;
