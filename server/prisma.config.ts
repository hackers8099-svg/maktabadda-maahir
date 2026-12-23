import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// The same .env the PHP code reads.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL ?? 'mysql://root:@127.0.0.1:3306/maktabad' },
});
