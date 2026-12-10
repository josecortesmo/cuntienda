-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'TRANSFER', 'CARD');

-- AlterTable
ALTER TABLE "sales" ADD COLUMN     "payment_method" "PaymentMethod" NOT NULL DEFAULT 'CASH';
