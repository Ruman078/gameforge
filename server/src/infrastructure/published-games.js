import { createHash, randomUUID } from 'node:crypto';
import { invalid, missing } from '../domain/errors.js';
import { owned } from './projects.js';
import { transaction } from './database.js';

const MAX_GAME_BYTES = 4 * 1024 * 1024;
const thumbnails = {
  platformer: '/art/cover-platformer.png',
  arcade: '/art/cover-arcade.png',
  runner: '/art/cover-runner.png',
  'top-down': '/art/cover-top-down.png'
};
const publicColumns = `id, title, creator_name AS creator, description, template,
  thumbnail_path AS "thumbnailPath", published_at AS "publishedAt",
  position('name="gameforge-phaser" content="shared"' in game_html) > 0 AS "sharedPhaser"`;

export class PublishedGames {
  constructor(pool) { this.pool = pool; }

  async status(owner, projectId) {
    const row = (await this.pool.query(
      `SELECT ${publicColumns} FROM published_games WHERE project_id=$1 AND user_id=$2`,
      [projectId, owner]
    )).rows[0];
    return row ? { published: true, ...row } : { published: false };
  }

  async publish(owner, projectId, html) {
    const byteSize = Buffer.byteLength(html, 'utf8');
    if (!byteSize || byteSize > MAX_GAME_BYTES) {
      throw invalid('The exported game must be smaller than 4 MiB to publish.');
    }
    if (!html.startsWith('<!doctype html>') || !html.includes('id="gf-bundle"')) {
      throw invalid('Only a standalone GameForge HTML export can be published.');
    }
    const contentHash = createHash('sha256').update(html).digest('hex');
    return transaction(this.pool, async client => {
      const project = await owned(client, owner, projectId, true);
      const account = (await client.query('SELECT username FROM users WHERE id=$1',[owner])).rows[0];
      if (!account) throw missing();
      const title = String(project.metadata.name || 'Untitled game').trim().slice(0,120) || 'Untitled game';
      const description = String(project.metadata.description || '').trim().slice(0,500);
      const template = String(project.metadata.template || '').slice(0,40);
      const thumbnailPath = thumbnails[template] || '/og-image.png';
      const saved = (await client.query(`
        INSERT INTO published_games(id,project_id,user_id,title,creator_name,description,template,thumbnail_path,game_html,byte_size,content_hash)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        ON CONFLICT(project_id) DO UPDATE SET
          user_id=EXCLUDED.user_id,
          title=EXCLUDED.title,
          creator_name=EXCLUDED.creator_name,
          description=EXCLUDED.description,
          template=EXCLUDED.template,
          thumbnail_path=EXCLUDED.thumbnail_path,
          game_html=EXCLUDED.game_html,
          byte_size=EXCLUDED.byte_size,
          content_hash=EXCLUDED.content_hash,
          published_at=now()
        RETURNING ${publicColumns}`,
      [randomUUID(),projectId,owner,title,account.username,description,template,thumbnailPath,html,byteSize,contentHash])).rows[0];
      return { published: true, ...saved, byteSize };
    });
  }

  async unpublish(owner, projectId) {
    const result = await this.pool.query('DELETE FROM published_games WHERE project_id=$1 AND user_id=$2',[projectId,owner]);
    return { published: false, removed: result.rowCount > 0 };
  }

  async byId(id) {
    return (await this.pool.query(`SELECT ${publicColumns} FROM published_games WHERE id=$1`,[id])).rows[0] || null;
  }

  async htmlById(id) {
    return (await this.pool.query('SELECT game_html AS html FROM published_games WHERE id=$1',[id])).rows[0]?.html ?? null;
  }

  async allIds() {
    return (await this.pool.query('SELECT id FROM published_games ORDER BY published_at DESC,id')).rows.map(row=>row.id);
  }

  async report(gameId, category, details) {
    const row = (await this.pool.query(`
      INSERT INTO reports (game_id, game_title, category, details)
      SELECT id, title, $2, $3 FROM published_games WHERE id=$1
      RETURNING id, created_at AS "createdAt"
    `, [gameId, category, details])).rows[0];
    if (!row) throw missing();
    return row;
  }
}
