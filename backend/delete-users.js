const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.user.deleteMany({
  where: {
    email: {
      notIn: ['employee@eoffice.com', 'senior@eoffice.com', 'authority@eoffice.com']
    }
  }
}).then(res => {
  console.log('Deleted:', res.count);
}).catch(e => {
  console.error('Error:', e);
}).finally(() => {
  p.$disconnect();
});
