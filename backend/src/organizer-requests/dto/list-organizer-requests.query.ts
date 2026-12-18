import { IsEnum, IsOptional } from 'class-validator';
import { OrganizerRequestStatus } from '../organizer-request.entity.js';

export class ListOrganizerRequestsQuery {
  @IsOptional()
  @IsEnum(OrganizerRequestStatus)
  status?: OrganizerRequestStatus;
}
