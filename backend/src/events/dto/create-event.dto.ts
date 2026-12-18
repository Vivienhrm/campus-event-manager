import { IsInt, IsISO8601, IsNotEmpty, IsNumber, IsOptional, IsString, Length, MaxLength, Min } from 'class-validator';

export class CreateEventDto {
  @IsString()
  @Length(3, 255)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  description: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  location: string;

  @IsISO8601()
  startAt: string;

  @IsISO8601()
  endAt: string;

  @IsInt()
  @Min(1)
  capacity: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price?: number | null;
}
