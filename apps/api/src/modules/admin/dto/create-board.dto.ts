import { Transform } from 'class-transformer';
import { AccessRule, IdentityMode, WriteAccessRule } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
} from 'class-validator';

export class CreateBoardDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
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
  showTopAd!: boolean;

  @IsBoolean()
  showListMiddleAd!: boolean;

  @IsBoolean()
  showBottomAd!: boolean;
}
