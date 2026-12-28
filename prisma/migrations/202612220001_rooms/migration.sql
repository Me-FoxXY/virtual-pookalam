-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PaletteColor" AS ENUM ('maroon', 'orange', 'saffron', 'purple', 'lavender', 'white', 'pink', 'green', 'yellow', 'red');

-- CreateTable
CREATE TABLE "Room" (
    "code" TEXT NOT NULL,
    "designId" TEXT NOT NULL,
    "locked" BOOLEAN NOT NULL DEFAULT false,
    "closed" BOOLEAN NOT NULL DEFAULT false,
    "generation" INTEGER NOT NULL DEFAULT 0,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Room_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "Participant" (
    "id" TEXT NOT NULL,
    "roomCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "digest" TEXT NOT NULL,
    "host" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "removed" BOOLEAN NOT NULL DEFAULT false,
    "lastPaint" TIMESTAMP(3),

    CONSTRAINT "Participant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoomCell" (
    "roomCode" TEXT NOT NULL,
    "sectionId" TEXT NOT NULL,
    "color" "PaletteColor" NOT NULL,
    "filledBy" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "RoomCell_pkey" PRIMARY KEY ("roomCode","sectionId")
);

-- CreateTable
CREATE TABLE "EntryLimit" (
    "key" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EntryLimit_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Participant_digest_key" ON "Participant"("digest");

-- CreateIndex
CREATE UNIQUE INDEX "Participant_roomCode_nameKey_key" ON "Participant"("roomCode", "nameKey");

-- CreateIndex
CREATE UNIQUE INDEX "Participant_roomCode_id_key" ON "Participant"("roomCode", "id");

-- CreateIndex
CREATE INDEX "EntryLimit_expires_idx" ON "EntryLimit"("expires");

-- AddForeignKey
ALTER TABLE "Participant" ADD CONSTRAINT "Participant_roomCode_fkey" FOREIGN KEY ("roomCode") REFERENCES "Room"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomCell" ADD CONSTRAINT "RoomCell_roomCode_fkey" FOREIGN KEY ("roomCode") REFERENCES "Room"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomCell" ADD CONSTRAINT "RoomCell_roomCode_filledBy_fkey" FOREIGN KEY ("roomCode", "filledBy") REFERENCES "Participant"("roomCode", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
