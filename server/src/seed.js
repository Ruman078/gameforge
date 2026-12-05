import bcrypt from 'bcryptjs';
import { createProject } from '../../shared/game.js';
import { z } from 'zod';
import { readConfig } from './config.js';
import { openPool } from './infrastructure/database.js';
import { Projects } from './infrastructure/projects.js';
import { migrate } from './infrastructure/migrate.js';

const pool=openPool(readConfig());
try {
  if(process.env.NODE_ENV==='production') throw Error('The development seed is disabled in production.');
  const email=z.string().email().parse(process.env.DEMO_EMAIL || 'demo@example.test').toLowerCase();
  const password=z.string().min(12).max(72).parse(process.env.DEMO_PASSWORD);
  await migrate(pool);
  const result=await pool.query('INSERT INTO users(username,email,password_hash) VALUES($1,$2,$3) ON CONFLICT(email) DO NOTHING RETURNING id',['Demo Creator',email,await bcrypt.hash(password,12)]);
  if(result.rowCount){
    await new Projects(pool).create(result.rows[0].id,createProject({template:'platformer'}));
    console.log('Created a demo account with an editable Mosslight Hollow platformer.');
  } else console.log('The demo account already exists. Existing account and projects were preserved.');
} catch(error) {console.error('Seed failed. Supply DEMO_EMAIL and DEMO_PASSWORD (12–72 characters).',error.message);process.exitCode=1;}
finally {await pool.end();}
