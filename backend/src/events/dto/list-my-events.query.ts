import { IsEnum, IsOptional } from 'class-validator';
import { EventStatus } from '../event.entity.js';

export class ListMyEventsQuery {
  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;
}
