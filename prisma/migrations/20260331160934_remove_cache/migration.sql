/*
  Warnings:

  - You are about to drop the `IpCountryCache` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE "AuthEvent" ADD COLUMN "countryCode" TEXT;

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "IpCountryCache";
PRAGMA foreign_keys=on;
