import { IsBoolean } from 'class-validator';

export class UpdateBoardVisibilityDto {
  @IsBoolean()
  isActive!: boolean;
}
