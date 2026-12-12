-- DropForeignKey
ALTER TABLE "email_verification_tokens" DROP CONSTRAINT "email_verification_tokens_userId_fkey";

-- DropTable
DROP TABLE "email_verification_tokens";

-- DropIndex
DROP INDEX IF EXISTS "users_emailVerified_idx";

-- AlterTable
ALTER TABLE "users"
DROP COLUMN "emailVerified",
DROP COLUMN "emailVerifiedAt";

-- One-time explicit currency conversion of USD-scale sample records to Indian Rupees (INR)
UPDATE "events" SET "ticketPrice" = 1499.00 WHERE "eventCode" = 'VYBE-MUS-101' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 1299.00 WHERE "eventCode" = 'VYBE-MUS-102' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 999.00 WHERE "eventCode" = 'VYBE-MUS-103' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 1999.00 WHERE "eventCode" = 'VYBE-MUS-104' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 3999.00 WHERE "eventCode" = 'VYBE-TECH-201' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 2499.00 WHERE "eventCode" = 'VYBE-TECH-202' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 799.00 WHERE "eventCode" = 'VYBE-TECH-203' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 1499.00 WHERE "eventCode" = 'VYBE-SPT-301' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 2199.00 WHERE "eventCode" = 'VYBE-SPT-302' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 699.00 WHERE "eventCode" = 'VYBE-SPT-303' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 899.00 WHERE "eventCode" = 'VYBE-THR-401' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 1199.00 WHERE "eventCode" = 'VYBE-THR-402' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 4999.00 WHERE "eventCode" = 'VYBE-CNF-501' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 2799.00 WHERE "eventCode" = 'VYBE-CNF-502' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 799.00 WHERE "eventCode" = 'VYBE-ART-601' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = 499.00 WHERE "eventCode" = 'VYBE-ART-602' AND "ticketPrice" < 300;
UPDATE "events" SET "ticketPrice" = ROUND("ticketPrice" * 20, 2) WHERE "ticketPrice" < 300;

UPDATE "bookings" b
SET "totalPrice" = e."ticketPrice" * b."tickets"
FROM "events" e
WHERE b."eventId" = e."id" AND b."totalPrice" < 500;
