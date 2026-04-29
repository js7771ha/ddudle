import { BadRequestException } from '@nestjs/common';

export type DatabaseId = bigint;
type NumericIdInput = bigint | number | string;

type SerializeIds<T> =
  T extends bigint ? number :
  T extends Date ? Date :
  T extends Uint8Array ? T :
  T extends Array<infer U> ? SerializeIds<U>[] :
  T extends object ? { [K in keyof T]: SerializeIds<T[K]> } :
  T;

export function parseDatabaseId(value: NumericIdInput, fieldName = 'id'): DatabaseId {
  if (typeof value === 'bigint') {
    return value;
  }

  if (typeof value === 'number') {
    if (Number.isSafeInteger(value) && value > 0) {
      return BigInt(value);
    }

    throw new BadRequestException(`${fieldName} must be a positive safe integer`);
  }

  const normalized = value.trim();
  if (/^[1-9]\d*$/.test(normalized)) {
    return BigInt(normalized);
  }

  throw new BadRequestException(`${fieldName} must be a positive integer`);
}

export function parseOptionalDatabaseId(
  value: NumericIdInput | null | undefined,
  fieldName = 'id',
) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  return parseDatabaseId(value, fieldName);
}

export function serializeDatabaseId(value: bigint | number) {
  const normalized = typeof value === 'bigint' ? Number(value) : value;

  if (!Number.isSafeInteger(normalized)) {
    throw new RangeError(`database id exceeds Number.MAX_SAFE_INTEGER: ${value.toString()}`);
  }

  return normalized;
}

export function serializeBigIntIds<T>(value: T): SerializeIds<T> {
  if (typeof value === 'bigint') {
    return serializeDatabaseId(value) as SerializeIds<T>;
  }

  if (value === null || value === undefined) {
    return value as SerializeIds<T>;
  }

  if (value instanceof Date || Buffer.isBuffer(value)) {
    return value as SerializeIds<T>;
  }

  if (Array.isArray(value)) {
    return value.map((entry) => serializeBigIntIds(entry)) as SerializeIds<T>;
  }

  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, serializeBigIntIds(entry)]),
    ) as SerializeIds<T>;
  }

  return value as SerializeIds<T>;
}

export function stringifyDatabaseId(value: NumericIdInput) {
  return parseDatabaseId(value).toString();
}
