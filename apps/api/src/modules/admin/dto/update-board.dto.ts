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

export class UpdateBoardDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsEnum(IdentityMode)
  identityMode?: IdentityMode;

  @IsOptional()
  @IsEnum(AccessRule)
  readRule?: AccessRule;

  @IsOptional()
  @IsEnum(WriteAccessRule)
  writeRule?: WriteAccessRule;

  @IsOptional()
  @IsBoolean()
  boardTopAd?: boolean;

  @IsOptional()
  @IsBoolean()
  boardListMiddleAd?: boolean;

  @IsOptional()
  @IsBoolean()
  postTopAd?: boolean;

  @IsOptional()
  @IsBoolean()
  postBottomAd?: boolean;
}
