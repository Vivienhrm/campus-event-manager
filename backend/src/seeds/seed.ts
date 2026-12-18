// Fills the database with demo data. Development and demo only.
import dataSource from '../data-source.js';
import type { Seeder } from './seeder.js';
import { eventsSeeder } from './events.seeder.js';
import { organizerRequestsSeeder } from './organizer-requests.seeder.js';
import { usersSeeder } from './users.seeder.js';

// Users before the events that reference them
const seeders: Seeder[] = [usersSeeder, eventsSeeder, organizerRequestsSeeder];

if (process.env.NODE_ENV === 'production') {
  console.error('Seed refused: NODE_ENV=production.');
  process.exit(1);
}

await dataSource.initialize();
try {
  for (const seeder of seeders) {
    console.log(`Seeding ${seeder.name}...`);
    await seeder.run(dataSource);
  }
  console.log(`Seed done (${seeders.length} seeder(s)).`);
} finally {
  await dataSource.destroy();
}
