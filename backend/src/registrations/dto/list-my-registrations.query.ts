import { IsIn, IsOptional } from 'class-validator';

export class ListMyRegistrationsQuery {
  @IsOptional()
  @IsIn(['upcoming', 'past'])
  when?: 'upcoming' | 'past';
}
