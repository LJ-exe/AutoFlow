ALTER TABLE `recurring_expenses` ADD COLUMN `activeFrom` DATE NULL;

UPDATE `recurring_expenses`
SET `activeFrom` = `startsOn`
WHERE `activeFrom` IS NULL;

ALTER TABLE `recurring_expenses` MODIFY COLUMN `activeFrom` DATE NOT NULL;
