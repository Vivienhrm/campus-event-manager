import { OrganizerRequest } from '../organizer-requests/organizer-request.entity.js';
import { User } from '../users/user.entity.js';
import type { Seeder } from './seeder.js';

export const organizerRequestsSeeder: Seeder = {
  name: 'organizer-requests',
  async run(dataSource) {
    const member = await dataSource.getRepository(User).findOneByOrFail({ email: 'membre.demo@univ-pau.fr' });
    const repo = dataSource.getRepository(OrganizerRequest);
    if (await repo.existsBy({ user: { id: member.id } })) {
      console.log('  = request of membre.demo (already there)');
      return;
    }
    await repo.save(
      repo.create({ user: member, motivation: 'Je préside le BDE et souhaite publier nos soirées sur la plateforme.' }),
    );
    console.log('  + PENDING request of membre.demo');
  },
};
