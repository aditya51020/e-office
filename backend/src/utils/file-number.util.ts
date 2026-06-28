import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function generateFileNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.file.count();
  const sequence = (count + 1).toString().padStart(4, '0');
  return `FILE-${year}-${sequence}`;
}
