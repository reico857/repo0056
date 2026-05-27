import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class SubmitChangeDto {
  @IsString()
  @IsNotEmpty()
  bankCardNumber: string;

  @IsString()
  @IsNotEmpty()
  bankName: string;

  @IsString()
  @IsOptional()
  remarks?: string;
}
