import { readConfig } from '../config.js';
import { getPool } from './database.js';
import { PublishedGames } from './published-games.js';

let context;
export function getPublishedContext() {
  if (!context) {
    const config = readConfig();
    const pool = getPool(config);
    context = {config,pool,published:new PublishedGames(pool)};
  }
  return context;
}
