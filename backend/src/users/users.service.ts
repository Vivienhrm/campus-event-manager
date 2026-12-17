import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity.js';

// Data needed to create an account (role defaults to MEMBER in the entity)
export type CreateUserData = Pick<User, 'email' | 'passwordHash' | 'firstName' | 'lastName'>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOneBy({ email });
  }

  findById(id: number): Promise<User | null> {
    return this.users.findOneBy({ id });
  }

  create(data: CreateUserData): Promise<User> {
    return this.users.save(this.users.create(data));
  }

  // Logout: every token signed with the previous version becomes invalid
  async incrementTokenVersion(id: number): Promise<void> {
    await this.users.increment({ id }, 'tokenVersion', 1);
  }
}
