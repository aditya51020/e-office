-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "mimetype" TEXT NOT NULL DEFAULT 'application/octet-stream',
ADD COLUMN     "size" INTEGER NOT NULL DEFAULT 0;
