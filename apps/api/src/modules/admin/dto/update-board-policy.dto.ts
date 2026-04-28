import { AccessRule, IdentityMode, WriteAccessRule } from '@prisma/client';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';

export class UpdateBoardPolicyDto {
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
