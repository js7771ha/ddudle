import {
  AccessRule,
  IdentityMode,
  PrismaClient,
  WriteAccessRule,
} from '@prisma/client';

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

type SeedBoardNode = {
  slug: string;
  name: string;
  children?: SeedBoardNode[];
};

const dcInspiredBoardCatalog: SeedBoardNode = {
  slug: 'main-board',
  name: '메인 게시판',
  children: [
    {
      slug: 'game',
      name: '게임',
      children: [
        { slug: 'league-of-legends', name: '리그 오브 레전드' },
        { slug: 'sound-voltex', name: '사운드 볼텍스' },
        { slug: 'pokemon', name: '포켓몬스터' },
        { slug: 'idolmaster', name: '아이돌마스터' },
        { slug: 'maplestory', name: '메이플스토리' },
        { slug: 'battlegrounds', name: '배틀그라운드' },
        { slug: 'goddess-of-victory-nikke', name: '승리의 여신 니케' },
        { slug: 'fc-online', name: 'FC 온라인' },
        { slug: 'dungeon-and-fighter', name: '던전앤파이터' },
        { slug: 'lost-ark', name: '로스트아크' },
      ],
    },
    {
      slug: 'entertainment',
      name: '연예/방송',
      children: [
        { slug: 'gfriend', name: '걸그룹 여자친구' },
        { slug: 'hidden-singer', name: '히든싱어' },
        { slug: 'iu', name: '아이유' },
        { slug: 'im-jaebeum', name: '임재범' },
        { slug: 'park-hyo-shin', name: '박효신' },
        { slug: 'park-ji-hoon', name: '박지훈' },
        { slug: 'park-bo-gum', name: '박보검' },
        { slug: 'blackpink', name: '블랙핑크' },
        { slug: 'bts', name: '방탄소년단' },
        { slug: 'korean-drama', name: '기타 국내 드라마' },
      ],
    },
    {
      slug: 'sports',
      name: '스포츠',
      children: [
        { slug: 'overseas-baseball', name: '해외야구' },
        { slug: 'kia-tigers', name: 'KIA 타이거즈' },
        { slug: 'womens-basketball', name: '여자농구' },
        { slug: 'kiwoom-heroes', name: '키움 히어로즈' },
        { slug: 'lotte-giants', name: '롯데 자이언츠' },
        { slug: 'pro-wrestling', name: '프로레슬링' },
        { slug: 'hanwha-eagles', name: '한화 이글스' },
        { slug: 'samsung-lions', name: '삼성 라이온즈' },
        { slug: 'overseas-football', name: '해외축구' },
        { slug: 'lg-twins', name: 'LG 트윈스' },
      ],
    },
    {
      slug: 'edu-finance-it',
      name: '교육/금융/IT',
      children: [
        { slug: 'four-year-university', name: '4년제 대학' },
        { slug: 'police-exam', name: '순경' },
        { slug: 'loans', name: '대출' },
        { slug: 'certificates', name: '자격증' },
        { slug: 'employment', name: '취업' },
        { slug: 'pc-build', name: '컴퓨터 본체' },
        { slug: 'iphone', name: '아이폰' },
        { slug: 'stocks', name: '주식' },
        { slug: 'small-business', name: '중소기업' },
        { slug: 'facility-management', name: '시설관리' },
      ],
    },
    {
      slug: 'travel-food-bio',
      name: '여행/음식/생물',
      children: [
        { slug: 'hiking', name: '등산' },
        { slug: 'reptiles-amphibians', name: '파충류, 양서류' },
        { slug: 'animal-etc', name: '동물,기타' },
        { slug: 'dogs', name: '멍멍이' },
        { slug: 'other-food', name: '기타음식' },
        { slug: 'plants', name: '식물' },
        { slug: 'cities', name: '도시' },
        { slug: 'chicken', name: '치킨' },
        { slug: 'domestic-travel', name: '국내여행' },
        { slug: 'camping', name: '캠핑' },
      ],
    },
    {
      slug: 'hobby-life',
      name: '취미/생활',
      children: [
        { slug: 'fantasy', name: '판타지' },
        { slug: 'part-time', name: '아르바이트' },
        { slug: 'comics', name: '만화' },
        { slug: 'cartoon-serial', name: '카툰-연재' },
        { slug: 'cars', name: '자동차' },
        { slug: 'hiphop', name: '힙합' },
        { slug: 'toys', name: '토이' },
        { slug: 'mystery', name: '미스터리' },
        { slug: 'diet', name: '다이어트' },
        { slug: 'dating-advice', name: '연애상담' },
      ],
    },
  ],
};

const defaultBoardPolicy = {
  identityMode: IdentityMode.NICKNAME,
  readRule: AccessRule.PUBLIC,
  writeRule: WriteAccessRule.VERIFIED_MEMBER,
  boardTopAd: false,
  boardListMiddleAd: false,
  postTopAd: false,
  postBottomAd: false,
} as const;

async function main() {
  const operatorRole = await prisma.role.upsert({
    where: { name: 'operator' },
    update: {},
    create: { name: 'operator' },
  });

  const permissions = await Promise.all(
    permissionCodes.map((code) =>
      prisma.permission.upsert({
        where: { code },
        update: {},
        create: { code },
      }),
    ),
  );

  await prisma.$transaction(
    permissions.map((permission) =>
      prisma.rolePermission.upsert({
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
      }),
    ),
  );

  await upsertBoardTree(dcInspiredBoardCatalog, null, 1);
}

async function upsertBoardTree(
  node: SeedBoardNode,
  parent: { id: bigint; pathSlug: string } | null,
  depth: number,
  sortOrderBase = 0,
) {
  const pathSlug = parent ? `${parent.pathSlug}/${node.slug}` : node.slug;

  const board = await prisma.board.upsert({
    where: { pathSlug },
    update: {
      slug: node.slug,
      name: node.name,
      depth,
      parentId: parent?.id ?? null,
      isActive: true,
      sortOrder: sortOrderBase,
      policy: {
        upsert: {
          update: defaultBoardPolicy,
          create: defaultBoardPolicy,
        },
      },
    },
    create: {
      slug: node.slug,
      name: node.name,
      depth,
      parentId: parent?.id ?? null,
      pathSlug,
      isActive: true,
      sortOrder: sortOrderBase,
      policy: {
        create: defaultBoardPolicy,
      },
    },
    select: {
      id: true,
      pathSlug: true,
    },
  });

  if (!node.children || node.children.length === 0) {
    return;
  }

  for (const [index, child] of node.children.entries()) {
    await upsertBoardTree(child, board, depth + 1, index + 1);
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
