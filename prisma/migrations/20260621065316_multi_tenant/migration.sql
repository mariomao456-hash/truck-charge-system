-- 多租户迁移：先创建默认公司，再把旧数据挂到该公司下

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "contactName" TEXT,
    "contactPhone" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO "Organization" ("id", "name", "status", "createdAt")
VALUES ('legacy-default-org', '默认公司（迁移）', 'ACTIVE', CURRENT_TIMESTAMP);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;

CREATE TABLE "new_Driver" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "fleet" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Driver_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Driver" ("createdAt", "fleet", "id", "name", "phone", "status", "organizationId")
SELECT "createdAt", "fleet", "id", "name", "phone", "status", 'legacy-default-org' FROM "Driver";
DROP TABLE "Driver";
ALTER TABLE "new_Driver" RENAME TO "Driver";
CREATE UNIQUE INDEX "Driver_organizationId_phone_key" ON "Driver"("organizationId", "phone");

CREATE TABLE "new_Vehicle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "plateNumber" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "fleet" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Vehicle_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Vehicle" ("createdAt", "fleet", "id", "model", "plateNumber", "status", "organizationId")
SELECT "createdAt", "fleet", "id", "model", "plateNumber", "status", 'legacy-default-org' FROM "Vehicle";
DROP TABLE "Vehicle";
ALTER TABLE "new_Vehicle" RENAME TO "Vehicle";
CREATE UNIQUE INDEX "Vehicle_organizationId_plateNumber_key" ON "Vehicle"("organizationId", "plateNumber");

CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT,
    "account" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "displayPassword" TEXT,
    "role" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "driverId" TEXT,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "User_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_User" ("account", "createdAt", "displayPassword", "driverId", "id", "password", "role", "status", "organizationId")
SELECT "account", "createdAt", "displayPassword", "driverId", "id", "password", "role", "status", 'legacy-default-org' FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_account_key" ON "User"("account");
CREATE UNIQUE INDEX "User_driverId_key" ON "User"("driverId");

CREATE TABLE "new_ChargeRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "chargeDate" DATETIME NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "stationName" TEXT NOT NULL,
    "kwh" REAL NOT NULL,
    "amount" REAL NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "receiptImages" TEXT NOT NULL DEFAULT '[]',
    "note" TEXT,
    "reviewStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "rejectReason" TEXT,
    "isPriceAlert" BOOLEAN NOT NULL DEFAULT false,
    "isDuplicateAlert" BOOLEAN NOT NULL DEFAULT false,
    "reviewerId" TEXT,
    "reviewedAt" DATETIME,
    "correctionNote" TEXT,
    "lastModifiedById" TEXT,
    "lastModifiedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ChargeRecord_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ChargeRecord_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ChargeRecord_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ChargeRecord_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ChargeRecord_lastModifiedById_fkey" FOREIGN KEY ("lastModifiedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_ChargeRecord" ("amount", "chargeDate", "correctionNote", "createdAt", "driverId", "id", "isDuplicateAlert", "isPriceAlert", "kwh", "lastModifiedAt", "lastModifiedById", "note", "paymentMethod", "receiptImages", "rejectReason", "reviewStatus", "reviewedAt", "reviewerId", "stationName", "vehicleId", "organizationId")
SELECT "amount", "chargeDate", "correctionNote", "createdAt", "driverId", "id", "isDuplicateAlert", "isPriceAlert", "kwh", "lastModifiedAt", "lastModifiedById", "note", "paymentMethod", "receiptImages", "rejectReason", "reviewStatus", "reviewedAt", "reviewerId", "stationName", "vehicleId", 'legacy-default-org' FROM "ChargeRecord";
DROP TABLE "ChargeRecord";
ALTER TABLE "new_ChargeRecord" RENAME TO "ChargeRecord";

PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
