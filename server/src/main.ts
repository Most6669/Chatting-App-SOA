import { NestFactory } from '@nestjs/core';
import { existsSync } from 'fs';
import { AppModule } from './app.module';

async function startServer() {
  // Read the variables in server/.env (built into Node, no extra library)
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }

  // Stop early with a clear message if the database address is missing
  if (!process.env.MONGODB_URI) {
    console.error('ERROR: MONGODB_URI is missing.');
    console.error('Copy server/.env.example to server/.env and set MONGODB_URI.');
    process.exit(1);
  }

  const app = await NestFactory.create(AppModule);

  // Allow the Next.js pages (a different port) to call this server
  app.enableCors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' });

  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log('Server running on http://localhost:' + port);
}

startServer();
