import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

export function readConfig(env = process.env) {
  const values = z.object({
    DATABASE_URL: z.string().url().regex(/^postgres(ql)?:\/\//),
    MIGRATION_DATABASE_URL: z.string().default(''),
    DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(5).default(2),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    GOOGLE_CLIENT_ID: z.string().trim().default(''),
    RESEND_API_KEY: z.string().trim().default(''),
    RESEND_FROM: z.string().trim().default(''),
    CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    MAX_ASSET_SIZE_MB: z.coerce.number().positive().max(32).default(10),
    NODE_ENV: z.enum(['development','test','production']).default('development'),
    DATABASE_SSL: z.enum(['true','false']).optional()
  }).parse(env);
  if (values.JWT_ACCESS_SECRET === values.JWT_REFRESH_SECRET || [values.JWT_ACCESS_SECRET,values.JWT_REFRESH_SECRET].some(s=>s.startsWith('generate_'))) {
    throw Error('Configure distinct random JWT signing secrets in .env');
  }
  if (values.NODE_ENV === 'production' && new URL(values.CLIENT_ORIGIN).protocol !== 'https:') {
    throw Error('CLIENT_ORIGIN must use HTTPS in production');
  }
  return { ...values, CLIENT_ORIGIN: new URL(values.CLIENT_ORIGIN).origin };
}
