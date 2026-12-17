// Only used by the TypeORM CLI (migrations) and by the seed script.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Event } from './events/event.entity.js';
import { OrganizerRequest } from './organizer-requests/organizer-request.entity.js';
import { Registration } from './registrations/registration.entity.js';
import { User } from './users/user.entity.js';

if (existsSync('../.env')) process.loadEnvFile('../.env');

export default new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  timezone: 'Z',
  entities: [User, Event, Registration, OrganizerRequest],
  migrations: [join(import.meta.dirname, 'migrations', '*.js')],
});
