const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.user.findMany().then(res => {
  console.log(res.map(u => u.email));
}).finally(() => {
  p.$disconnect();
});
