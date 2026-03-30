-- CreateTable
CREATE TABLE "IpCountryCache" (
    "ipAddress" TEXT NOT NULL PRIMARY KEY,
    "countryCode" TEXT,
    "lookedUpAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
