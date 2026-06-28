import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  const fileCount = await prisma.file.count();
  const folderCount = await prisma.registryFolder.count();
  const userCount = await prisma.user.count();
  console.log(`Files: ${fileCount}, Folders: ${folderCount}, Users: ${userCount}`);
}

check()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
