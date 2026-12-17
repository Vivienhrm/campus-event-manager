import { IsIn } from 'class-validator';
import { OrganizerRequestStatus } from '../organizer-request.entity.js';

export class ReviewOrganizerRequestDto {
  @IsIn([OrganizerRequestStatus.ACCEPTED, OrganizerRequestStatus.REJECTED])
  decision: OrganizerRequestStatus.ACCEPTED | OrganizerRequestStatus.REJECTED;
}
