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
  showTopAd?: boolean;

  @IsOptional()
  @IsBoolean()
  showListMiddleAd?: boolean;

  @IsOptional()
  @IsBoolean()
  showBottomAd?: boolean;
}
