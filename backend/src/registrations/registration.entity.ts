import {
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { Event } from '../events/event.entity.js';
import { User } from '../users/user.entity.js';

// A member can only register once for the same event
@Entity('registrations')
@Unique(['user', 'event'])
export class Registration {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  user: Relation<User>;

  @ManyToOne(() => Event, { nullable: false, onDelete: 'CASCADE' })
  event: Relation<Event>;

  @CreateDateColumn()
  createdAt: Date;
}
