
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const fileId = 'd676c98f-2e4f-4c09-9d2a-53bdbb309703';
  const file = await prisma.file.findUnique({
    where: { id: fileId },
    include: {
      currentOwner: true,
      creator: true
    }
  });
  console.log('File Status:', file?.status);
  console.log('File Details:', JSON.stringify(file, null, 2));
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
