import { readConfig } from '../server/src/config.js';
import { getPool } from '../server/src/infrastructure/database.js';
import { createApp } from '../server/src/app.js';

let cachedApp;

function getApp() {
  if (!cachedApp) {
    const config = readConfig();
    const pool = getPool(config);
    cachedApp = createApp(pool, config);
  }
  return cachedApp;
}

export default function handler(req, res) {
  return getApp()(req, res);
}
