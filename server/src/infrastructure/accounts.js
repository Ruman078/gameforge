export class Accounts {
  constructor(pool) { this.pool = pool; }
  async create(client, {email, username}, hash) {
    return (await client.query('INSERT INTO users(email,username,password_hash) VALUES ($1,$2,$3) RETURNING id,username,email', [email,username,hash])).rows[0];
  }
  async byEmail(email) { return (await this.pool.query('SELECT * FROM users WHERE email=$1',[email])).rows[0]; }
  async byId(id, client=this.pool) { return (await client.query('SELECT * FROM users WHERE id=$1',[id])).rows[0]; }
  async googleAccount(client,{sub,email,username}) {
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['gameforge-google-email:'+email]);
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['gameforge-google-sub:'+sub]);
    const bySubject=await client.query('SELECT id,username,email,password_hash,google_sub FROM users WHERE google_sub=$1 FOR UPDATE',[sub]);
    if(bySubject.rowCount)return {user:bySubject.rows[0]};
    const byEmail=await client.query('SELECT id,username,email,password_hash,google_sub FROM users WHERE email=$1 FOR UPDATE',[email]);
    if(byEmail.rowCount){
      const user=byEmail.rows[0];
      if(user.google_sub&&user.google_sub!==sub)return {conflict:true};
      if(!user.google_sub){
        const linked=await client.query('UPDATE users SET google_sub=$2 WHERE id=$1 AND google_sub IS NULL RETURNING id,username,email,password_hash,google_sub',[user.id,sub]);
        if(linked.rowCount)return {user:linked.rows[0]};
      }
      const refreshed=await client.query('SELECT id,username,email,password_hash,google_sub FROM users WHERE id=$1',[user.id]);
      return refreshed.rows[0]?.google_sub===sub?{user:refreshed.rows[0]}:{conflict:true};
    }
    const created=await client.query('INSERT INTO users(email,username,password_hash,google_sub) VALUES($1,$2,NULL,$3) RETURNING id,username,email,password_hash,google_sub',[email,username,sub]);
    return {user:created.rows[0]};
  }
  async verifyCredentialIsCurrent(client,id,hash) {
    return (await client.query('SELECT id FROM users WHERE id=$1 AND password_hash=$2 FOR SHARE',[id,hash])).rowCount===1;
  }
  async newSession(client, id, userId, hash, expires) {
    await client.query('INSERT INTO refresh_sessions(id,user_id,token_hash,expires_at) VALUES($1,$2,$3,$4)', [id,userId,hash,expires]);
    await client.query('DELETE FROM refresh_sessions WHERE expires_at < now()');
  }
  async rotate(id, previous, next) {
    return (await this.pool.query('UPDATE refresh_sessions SET token_hash=$3 WHERE id=$1 AND token_hash=$2 AND expires_at>now() RETURNING user_id', [id,previous,next])).rows[0];
  }
  async active(userId, session) {
    return (await this.pool.query('SELECT 1 FROM refresh_sessions WHERE id=$1 AND user_id=$2 AND expires_at>now()',[session,userId])).rowCount === 1;
  }
  async revoke(hash) { await this.pool.query('DELETE FROM refresh_sessions WHERE token_hash=$1',[hash]); }
  async changePassword(client, id, hash, previousHash) {
    const result = await client.query('UPDATE users SET password_hash=$2 WHERE id=$1 AND password_hash IS NOT DISTINCT FROM $3',[id,hash,previousHash]);
    if (result.rowCount) await client.query('DELETE FROM refresh_sessions WHERE user_id=$1',[id]);
    return Boolean(result.rowCount);
  }
  async issuePasswordReset(client, userId, tokenHash, expiresAt) {
    await client.query('SELECT id FROM users WHERE id=$1 FOR UPDATE',[userId]);
    await client.query('DELETE FROM password_reset_tokens WHERE user_id=$1 OR expires_at <= now()',[userId]);
    await client.query('INSERT INTO password_reset_tokens(token_hash,user_id,expires_at) VALUES($1,$2,$3)',[tokenHash,userId,expiresAt]);
  }
  async consumePasswordReset(client, tokenHash) {
    return (await client.query('DELETE FROM password_reset_tokens WHERE token_hash=$1 AND expires_at>now() RETURNING user_id',[tokenHash])).rows[0]?.user_id ?? null;
  }
  async deletePasswordReset(tokenHash) {
    await this.pool.query('DELETE FROM password_reset_tokens WHERE token_hash=$1',[tokenHash]);
  }
  async clearPasswordResets(client, userId) {
    await client.query('DELETE FROM password_reset_tokens WHERE user_id=$1',[userId]);
  }
  async remove(id, hash) {
    return (await this.pool.query('DELETE FROM users WHERE id=$1 AND password_hash IS NOT DISTINCT FROM $2',[id,hash])).rowCount === 1;
  }
  async preferences(id) {
    return (await this.pool.query('SELECT preferences FROM user_preferences WHERE user_id=$1',[id])).rows[0]?.preferences ?? {};
  }
  async updatePreferences(id, prefs) {
    const query = 'INSERT INTO user_preferences(user_id,preferences) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET preferences=user_preferences.preferences || EXCLUDED.preferences RETURNING preferences';
    return (await this.pool.query(query,[id,JSON.stringify(prefs)])).rows[0].preferences;
  }
}
