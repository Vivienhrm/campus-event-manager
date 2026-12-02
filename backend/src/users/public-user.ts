import { User } from './user.entity.js';

// What the API returns for a user (contract: docs/api/auth.md).
// Built field by field so passwordHash can never leak, even if the entity grows.
export interface PublicUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: User['role'];
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
  };
}
