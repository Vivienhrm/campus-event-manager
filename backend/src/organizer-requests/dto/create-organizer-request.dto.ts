import { IsString, Length } from 'class-validator';

export class CreateOrganizerRequestDto {
  @IsString()
  @Length(20, 1000)
  motivation: string;
}
