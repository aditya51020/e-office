import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding RBAC with Hierarchical Workflow...');
  
  // Cleanup to ensure fresh sync and remove stale permissions
  await prisma.rolePermission.deleteMany({});
  console.log('Cleared existing role permissions for fresh sync.');

  const passwordHash = await bcrypt.hash('password123', 10);

  const permissions = [
    'CREATE_FILE',
    'UPLOAD_DOCUMENT',
    'VIEW_FILE',
    'EDIT_FILE',
    'FORWARD_FILE',
    'DIGITAL_SIGN',
    'ADD_REMARK',
    'SOFT_DELETE_FILE',
    'DECIDE_FILE',
    'CREATE_DRAFT',
    'FINALIZE_DRAFT',
    'VIEW_USERS',
    'APPROVE_USERS',
    'VIEW_AUDIT_LOGS',
    'HOLD_FILE',
    'APPROVE_FILE',
    'REJECT_FILE'
  ];

  const createdPermissions = await Promise.all(
    permissions.map((name) =>
      prisma.permission.upsert({
        where: { name },
        update: {},
        create: { name },
      }),
    ),
  );

  const roles = [
    { 
      name: 'EMPLOYEE', 
      perms: [
        'CREATE_FILE', 
        'UPLOAD_DOCUMENT', 
        'VIEW_FILE', 
        'EDIT_FILE', 
        'ADD_REMARK', 
        'FORWARD_FILE', 
        'CREATE_DRAFT', 
        // No FINALIZE_DRAFT or DIGITAL_SIGN
      ] 
    },
    { 
      name: 'SENIOR', 
      perms: [
        'VIEW_FILE', 
        'EDIT_FILE', 
        'FORWARD_FILE', 
        'DIGITAL_SIGN', 
        'ADD_REMARK', 
        'SOFT_DELETE_FILE', 
        'VIEW_USERS', 
        'APPROVE_USERS', 
        'VIEW_AUDIT_LOGS', 
        'CREATE_DRAFT', 
        'FINALIZE_DRAFT', 
        'DECIDE_FILE',
        'HOLD_FILE',
        'APPROVE_FILE',
        'REJECT_FILE'
      ] 
    },
    { 
      name: 'AUTHORITY', 
      perms: ['VIEW_FILE', 'ADD_REMARK', 'DECIDE_FILE', 'CREATE_DRAFT', 'FINALIZE_DRAFT', 'HOLD_FILE', 'APPROVE_FILE', 'REJECT_FILE'] 
    },
    {
      name: 'ADMINISTRATOR',
      perms: [
        'VIEW_FILE',
        'VIEW_AUDIT_LOGS',
        'VIEW_USERS',
        'APPROVE_USERS',
        'ADD_REMARK',
        'SOFT_DELETE_FILE'
      ]
    }
  ];

  const createdRoles = await Promise.all(
    roles.map((r) =>
      prisma.role.upsert({
        where: { name: r.name },
        update: {},
        create: { name: r.name },
      }),
    ),
  );

  const roleMap: Record<string, string> = createdRoles.reduce(
    (acc, role) => ({ ...acc, [role.name]: role.id }),
    {},
  );
  const permMap: Record<string, string> = createdPermissions.reduce(
    (acc, perm) => ({ ...acc, [perm.name]: perm.id }),
    {},
  );

  for (const r of roles) {
    for (const pName of r.perms) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roleMap[r.name],
            permissionId: permMap[pName],
          },
        },
        update: {},
        create: {
          roleId: roleMap[r.name],
          permissionId: permMap[pName],
        },
      });
    }
  }



  const testUsers = [
    { name: 'Employee User', email: 'employee@eoffice.com', role: 'EMPLOYEE' },
    { name: 'Senior Officer', email: 'senior@eoffice.com', role: 'SENIOR' },
    { name: 'Authority Figure', email: 'authority@eoffice.com', role: 'AUTHORITY' },
  ];

  for (const tu of testUsers) {
    await prisma.user.upsert({
      where: { email: tu.email },
      update: { 
        roleId: roleMap[tu.role],
        status: 'ACTIVE',
        passwordHash,
      },
      create: {
        name: tu.name,
        email: tu.email,
        roleId: roleMap[tu.role],
        status: 'ACTIVE',
        passwordHash,
      },
    });
    console.log(`Ensured test user: ${tu.name} (${tu.role}) status ACTIVE`);
  }

  console.log('Hierarchical RBAC Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
