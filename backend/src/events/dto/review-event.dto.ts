import { IsIn } from 'class-validator';
import { EventStatus } from '../event.entity.js';

export class ReviewEventDto {
  @IsIn([EventStatus.APPROVED, EventStatus.REJECTED])
  status: EventStatus.APPROVED | EventStatus.REJECTED;
}
