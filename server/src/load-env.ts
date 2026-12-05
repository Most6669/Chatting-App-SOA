import { existsSync } from 'fs';

// Read the variables in server/.env (built into Node, no extra library).
// main.ts imports this file first, so the variables exist before any other file needs them.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}
