import type { DataSource } from 'typeorm';

// Fills one part of the database with demo data.
export interface Seeder {
  name: string;
  run(dataSource: DataSource): Promise<void>;
}
