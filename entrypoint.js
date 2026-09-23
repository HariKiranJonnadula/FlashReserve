const { execSync } = require('child_process');

console.log('🔄 Checking database migrations and seed data in Docker...');

try {
  console.log('📦 Pushing Prisma schema to PostgreSQL...');
  execSync('npx prisma db push --skip-generate', { stdio: 'inherit' });
  
  console.log('🌱 Ensuring database seed (600 seats & demo users)...');
  execSync('npx ts-node prisma/seed.ts', { stdio: 'inherit' });
} catch (err) {
  console.warn('⚠️ Note during DB init (might already be initialized):', err.message);
}

console.log('🚀 Starting FlashReserve NestJS API Gateway...');
require('./apps/api/dist/main');
