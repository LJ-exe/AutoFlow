-- AlterTable
ALTER TABLE `expenses` ADD COLUMN `recurringExpenseId` INTEGER NULL,
    ADD COLUMN `recurringPeriod` VARCHAR(7) NULL,
    ADD COLUMN `supplierPaymentId` INTEGER NULL;

-- CreateTable
CREATE TABLE `recurring_expenses` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `category` ENUM('PARTS_PURCHASE', 'SALARY', 'RENT', 'UTILITIES', 'MAINTENANCE', 'MARKETING', 'TAXES', 'INSURANCE', 'OTHER') NOT NULL,
    `description` VARCHAR(255) NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `startsOn` DATE NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `expenses_supplierPaymentId_key` ON `expenses`(`supplierPaymentId`);

-- CreateIndex
CREATE INDEX `expenses_recurringExpenseId_idx` ON `expenses`(`recurringExpenseId`);

-- CreateIndex
CREATE UNIQUE INDEX `expenses_recurringExpenseId_recurringPeriod_key` ON `expenses`(`recurringExpenseId`, `recurringPeriod`);

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_recurringExpenseId_fkey` FOREIGN KEY (`recurringExpenseId`) REFERENCES `recurring_expenses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_supplierPaymentId_fkey` FOREIGN KEY (`supplierPaymentId`) REFERENCES `supplier_payments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
