import { Event, EventStatus } from '../events/event.entity.js';
import { Role, User } from '../users/user.entity.js';
import type { Seeder } from './seeder.js';
import { DEMO_USERS } from './users.seeder.js';

const DEMO_EVENTS = [
  {
    title: "Afterwork de rentrée du BDE",
    description: "Rencontre entre étudiants de toutes les filières autour d'un buffet.",
    location: "Campus UPPA de Pau, Maison de l'étudiant",
    startAt: new Date('2027-03-18T18:00:00+01:00'), endAt: new Date('2027-03-18T22:00:00+01:00'), capacity: 120, price: null,
    status: EventStatus.CANCELLED,
  },
  {
    title: "Conférence : DevOps en entreprise",
    description: "Retour d'expérience d'un ingénieur DevOps sur CI/CD et monitoring.",
    location: "Campus UPPA de Anglet, amphithéâtre",
    startAt: new Date('2027-04-08T14:00:00+02:00'), endAt: new Date('2027-04-08T16:00:00+02:00'), capacity: 80, price: null,
    status: EventStatus.APPROVED,
  },
  {
    title: "Tournoi de futsal inter-filières",
    description: "Tournoi par équipes de cinq, inscription individuelle.",
    location: "Campus UPPA de Bayonne, Gymnase universitaire",
    startAt: new Date('2027-04-22T09:00:00+02:00'), endAt: new Date('2027-04-22T17:00:00+02:00'), capacity: 40, price: "5.00",
    status: EventStatus.APPROVED,
  },
  {
    title: "Hackathon Green IT",
    description: "24 heures pour prototyper une application sobre en énergie.",
    location: "Campus UPPA de Pau, bâtiment Sciences et Techniques",
    startAt: new Date('2026-10-10T09:00:00+02:00'), endAt: new Date('2026-10-11T09:00:00+02:00'), capacity: 60, price: null,
    status: EventStatus.APPROVED,
  },
  {
    title: "Journée portes ouvertes du Master informatique",
    description: "Présentation des parcours, rencontre avec les enseignants et les étudiants.",
    location: "Campus UPPA de Anglet, bâtiment de la Technopole",
    startAt: new Date('2026-11-21T10:00:00+01:00'), endAt: new Date('2026-11-21T16:00:00+01:00'), capacity: 100, price: null,
    status: EventStatus.APPROVED,
  },
  {
    title: "Atelier CV et LinkedIn",
    description: "Atelier animé par le service d'insertion professionnelle.",
    location: "Campus UPPA de Anglet, hall",
    startAt: new Date('2027-03-25T10:00:00+01:00'), endAt: new Date('2027-03-25T12:00:00+01:00'), capacity: 25, price: null,
    status: EventStatus.PENDING,
  },
  {
    title: "Soirée jeux de société",
    description: "Jeux de plateau en libre accès, boissons offertes.",
    location: "Campus UPPA de Anglet, hall et cafétéria",
    startAt: new Date('2027-04-15T19:00:00+02:00'), endAt: new Date('2027-04-15T23:00:00+02:00'), capacity: 50, price: "2.00",
    status: EventStatus.REJECTED,
  },
];

export const eventsSeeder: Seeder = {
  name: 'events',
  async run(dataSource) {
    const organizerDemo = DEMO_USERS.find((u) => u.role === Role.ORGANIZER);
    if (!organizerDemo) throw new Error('DEMO_USERS has no ORGANIZER account.');
    const organizer = await dataSource.getRepository(User).findOneBy({ email: organizerDemo.email });
    if (!organizer) throw new Error(`Organizer ${organizerDemo.email} not found: run the users seeder first.`);

    const repo = dataSource.getRepository(Event);
    for (const demo of DEMO_EVENTS) {

      // If existing event, reset it to its demo values
      const existing = await repo.findOneBy({ title: demo.title, organizer: { id: organizer.id } });
      if (existing) {
        await repo.save(repo.merge(existing, demo));
        console.log(`  ~ ${demo.title} (updated)`);
        continue;
      }
      // Else missing event -> create it.
      await repo.save(repo.create({ ...demo, organizer }));
      console.log(`  + ${demo.title} (${demo.status})`);
    }
  },
};
