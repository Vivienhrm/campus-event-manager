import bcrypt from 'bcryptjs';
import { Role, User } from '../users/user.entity.js';
import type { Seeder } from './seeder.js';

// Demo accounts, one per role. Same password for all (demo only).
export const DEMO_USERS = [
  { email: 'membre.demo@univ-pau.fr', firstName: 'Marie', lastName: 'Membre', role: Role.MEMBER },
  { email: 'organisateur.demo@univ-pau.fr', firstName: 'Olivier', lastName: 'Organisateur', role: Role.ORGANIZER },
  { email: 'admin.demo@univ-pau.fr', firstName: 'Alice', lastName: 'Admin', role: Role.ADMIN },
];

export const usersSeeder: Seeder = {
  name: 'users',
  async run(dataSource) {
    const repo = dataSource.getRepository(User);
    const password = process.env.SEED_PASSWORD ?? 'campus-demo';
    const passwordHash = await bcrypt.hash(password, 10);

    for (const demo of DEMO_USERS) {
      // Idempotent: skip an account that already exists.
      if (await repo.existsBy({ email: demo.email })) {
        console.log(`  = ${demo.email} (already there)`);
        continue;
      }
      await repo.save(repo.create({ ...demo, passwordHash }));
      console.log(`  + ${demo.email} (${demo.role})`);
    }
  },
};
