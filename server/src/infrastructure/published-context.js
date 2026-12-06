import { readConfig } from '../config.js';
import { openPool } from './database.js';
import { PublishedGames } from './published-games.js';

let context;
export function getPublishedContext() {
  if (!context) {
    const config = readConfig();
    const pool = openPool(config);
    context = {config,pool,published:new PublishedGames(pool)};
  }
  return context;
}
