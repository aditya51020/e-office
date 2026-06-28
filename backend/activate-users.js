const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const result = await prisma.user.updateMany({
      data: { status: 'ACTIVE' }
    });
    console.log(`Successfully activated ${result.count} users`);
  } catch (error) {
    console.error('Failed to activate users:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
