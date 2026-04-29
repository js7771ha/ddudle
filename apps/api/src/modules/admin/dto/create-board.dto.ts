import { Transform } from 'class-transformer';
import { AccessRule, IdentityMode, WriteAccessRule } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  Matches,
  IsOptional,
  IsString,
} from 'class-validator';

const BOARD_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateBoardDto {
  @Transform(({ value }) => Number(value))
  @IsInt()
  depth!: number;

  @IsOptional()
  @Transform(({ value }) =>
    value === null || value === undefined || value === '' ? value : Number(value),
  )
  @IsInt()
  parentId?: number | null;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @Matches(BOARD_SLUG_PATTERN)
  slug!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsBoolean()
  isActive!: boolean;

  @IsInt()
  sortOrder!: number;

  @IsEnum(IdentityMode)
  identityMode!: IdentityMode;

  @IsEnum(AccessRule)
  readRule!: AccessRule;

  @IsEnum(WriteAccessRule)
  writeRule!: WriteAccessRule;

  @IsBoolean()
  boardTopAd!: boolean;

  @IsBoolean()
  boardListMiddleAd!: boolean;

  @IsBoolean()
  postTopAd!: boolean;

  @IsBoolean()
  postBottomAd!: boolean;
}
