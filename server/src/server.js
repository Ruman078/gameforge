import { readConfig } from './config.js';
import { openPool } from './infrastructure/database.js';
import { createApp } from './app.js';

try {
  const config=readConfig(), pool=openPool(config);
  await pool.query('SELECT 1 FROM schema_migrations LIMIT 1');
  const server=createApp(pool,config).listen(config.PORT,()=>console.log('GameForge API listening on port '+config.PORT));
  for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>server.close(()=>pool.end()));
} catch(err) {
  console.error('GameForge API could not start. Verify .env, PostgreSQL connectivity and npm run db:migrate.',err.issues?.map(i=>i.path.join('.')+' '+i.message).join(', ') || err.message);
  process.exitCode=1;
}
