-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ChargeRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    CONSTRAINT "ChargeRecord_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ChargeRecord_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ChargeRecord_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ChargeRecord_lastModifiedById_fkey" FOREIGN KEY ("lastModifiedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_ChargeRecord" ("amount", "chargeDate", "createdAt", "driverId", "id", "isDuplicateAlert", "isPriceAlert", "kwh", "note", "paymentMethod", "receiptImages", "rejectReason", "reviewStatus", "reviewedAt", "reviewerId", "stationName", "vehicleId") SELECT "amount", "chargeDate", "createdAt", "driverId", "id", "isDuplicateAlert", "isPriceAlert", "kwh", "note", "paymentMethod", "receiptImages", "rejectReason", "reviewStatus", "reviewedAt", "reviewerId", "stationName", "vehicleId" FROM "ChargeRecord";
DROP TABLE "ChargeRecord";
ALTER TABLE "new_ChargeRecord" RENAME TO "ChargeRecord";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
