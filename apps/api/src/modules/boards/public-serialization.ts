import { IdentityMode, Prisma } from '@prisma/client';

const PUBLIC_ANONYMOUS_NAME = '익명';

export function serializePublicAuthorName(
  identityMode: IdentityMode | null | undefined,
  nickname: string,
) {
  if (identityMode === IdentityMode.PUBLIC_ANONYMOUS) {
    return PUBLIC_ANONYMOUS_NAME;
  }

  return nickname;
}

export function readImageObjectKeys(value: Prisma.JsonValue | null | undefined) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0);
}
