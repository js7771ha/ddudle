import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const permissionCodes = [
  'member.manage',
  'board.manage',
  'moderation.manage',
  'ads.manage',
  'admin.manage',
] as const;

// BoardPolicy ad flags are not seeded explicitly here and rely on schema defaults:
// boardTopAd, boardListMiddleAd, postTopAd, postBottomAd.

async function main() {
  const operatorRole = await prisma.role.upsert({
    where: { name: 'operator' },
    update: {},
    create: { name: 'operator' },
  });

  for (const code of permissionCodes) {
    const permission = await prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code },
    });

    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: operatorRole.id,
          permissionId: permission.id,
        },
      },
      update: {},
      create: {
        roleId: operatorRole.id,
        permissionId: permission.id,
      },
    });
  }
}

main()
  .catch(async (error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
