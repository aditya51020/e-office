/*
  Warnings:

  - The values [CREATED,IN_PROGRESS,APPROVED,REJECTED,ON_HOLD] on the enum `FileStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `uploadedAt` on the `Document` table. All the data in the column will be lost.
  - You are about to drop the column `tags` on the `File` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `File` table. All the data in the column will be lost.
  - You are about to drop the `FileMovement` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[fileNumber,fileType,fileYear]` on the table `File` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `documentType` to the `Document` table without a default value. This is not possible if the table is not empty.
  - Added the required column `department` to the `File` table without a default value. This is not possible if the table is not empty.
  - Added the required column `fileYear` to the `File` table without a default value. This is not possible if the table is not empty.
  - Added the required column `subject` to the `File` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "FileType" AS ENUM ('GENERAL', 'CONFIDENTIAL', 'POLICY', 'PERSONNEL', 'FINANCIAL');

-- CreateEnum
CREATE TYPE "FolderStatus" AS ENUM ('ACTIVE', 'IN_TRANSIT', 'CLOSED');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('NOTE_SHEET', 'CORRESPONDENCE', 'DRAFT', 'ANNEXURE', 'ORDER', 'VERDICT', 'MINUTES');

-- AlterEnum
BEGIN;
CREATE TYPE "FileStatus_new" AS ENUM ('ACTIVE', 'CLOSED', 'PENDING', 'ARCHIVED');
ALTER TABLE "public"."File" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "File" ALTER COLUMN "status" TYPE "FileStatus_new" USING ("status"::text::"FileStatus_new");
ALTER TYPE "FileStatus" RENAME TO "FileStatus_old";
ALTER TYPE "FileStatus_new" RENAME TO "FileStatus";
DROP TYPE "public"."FileStatus_old";
ALTER TABLE "File" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';
COMMIT;

-- DropForeignKey
ALTER TABLE "FileMovement" DROP CONSTRAINT "FileMovement_fileId_fkey";

-- DropForeignKey
ALTER TABLE "FileMovement" DROP CONSTRAINT "FileMovement_fromUserId_fkey";

-- DropForeignKey
ALTER TABLE "FileMovement" DROP CONSTRAINT "FileMovement_noteId_fkey";

-- DropForeignKey
ALTER TABLE "FileMovement" DROP CONSTRAINT "FileMovement_toUserId_fkey";

-- DropIndex
DROP INDEX "File_fileNumber_key";

-- AlterTable
ALTER TABLE "Document" DROP COLUMN "uploadedAt",
ADD COLUMN     "description" TEXT,
ADD COLUMN     "documentType" "DocumentType" NOT NULL,
ADD COLUMN     "folderId" TEXT,
ADD COLUMN     "uploadDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "versionNumber" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "File" DROP COLUMN "tags",
DROP COLUMN "title",
ADD COLUMN     "category" TEXT,
ADD COLUMN     "department" TEXT NOT NULL,
ADD COLUMN     "fileType" "FileType" NOT NULL DEFAULT 'GENERAL',
ADD COLUMN     "fileYear" INTEGER NOT NULL,
ADD COLUMN     "filingDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "subject" TEXT NOT NULL,
ALTER COLUMN "status" SET DEFAULT 'ACTIVE';

-- DropTable
DROP TABLE "FileMovement";

-- DropEnum
DROP TYPE "MovementAction";

-- CreateTable
CREATE TABLE "RegistryFolder" (
    "id" TEXT NOT NULL,
    "folderNumber" TEXT NOT NULL,
    "fileId" TEXT NOT NULL,
    "creationDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "currentLocation" TEXT NOT NULL,
    "status" "FolderStatus" NOT NULL DEFAULT 'ACTIVE',

    CONSTRAINT "RegistryFolder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FolderMovement" (
    "id" TEXT NOT NULL,
    "folderId" TEXT NOT NULL,
    "fromSection" TEXT NOT NULL,
    "toSection" TEXT NOT NULL,
    "movementDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "receivedById" TEXT NOT NULL,
    "remarks" TEXT,

    CONSTRAINT "FolderMovement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RegistryFolder_folderNumber_key" ON "RegistryFolder"("folderNumber");

-- CreateIndex
CREATE UNIQUE INDEX "File_fileNumber_fileType_fileYear_key" ON "File"("fileNumber", "fileType", "fileYear");

-- AddForeignKey
ALTER TABLE "RegistryFolder" ADD CONSTRAINT "RegistryFolder_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "File"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FolderMovement" ADD CONSTRAINT "FolderMovement_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "RegistryFolder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FolderMovement" ADD CONSTRAINT "FolderMovement_receivedById_fkey" FOREIGN KEY ("receivedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "RegistryFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
