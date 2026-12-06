import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { OAuth2Client } from 'google-auth-library';
import { ApiError } from '../domain/errors.js';
import { Accounts } from '../infrastructure/accounts.js';
import { transaction } from '../infrastructure/database.js';
import { sendPasswordResetEmail as sendResendEmail } from '../infrastructure/email.js';

const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(8).refine(p => Buffer.byteLength(p) <= 72,'Passwords support up to 72 UTF-8 bytes.');
const resetTokenLife = 20 * 60 * 1000;
const username = z.string().trim().min(2).max(48).regex(/^[\p{L}\p{N}_ .-]+$/u);
const denied = () => new ApiError(401,'UNAUTHENTICATED','Sign in with a valid session.');
const badLogin = () => new ApiError(401,'INVALID_CREDENTIALS','The email or password is incorrect.');
const publicUser = user => ({id:user.id,username:user.username,email:user.email,hasPassword:!!user.password_hash});
const refreshLife = 7 * 86400000;

export class Authentication {
  constructor(pool,config,googleClient,emailSender) {
    this.pool = pool;
    this.config = config;
    this.accounts = new Accounts(pool);
    this.googleClient = googleClient || (config.GOOGLE_CLIENT_ID ? new OAuth2Client(config.GOOGLE_CLIENT_ID) : null);
    this.emailSender = emailSender || (message => sendResendEmail({
      apiKey:config.RESEND_API_KEY,from:config.RESEND_FROM,...message
    }));
    this.dummyHash = bcrypt.hash(randomBytes(24).toString('hex'),12);
  }
  hash(raw) { return createHmac('sha256',this.config.JWT_REFRESH_SECRET).update(raw).digest('hex'); }
  access(userId,session) {
    return jwt.sign({ sid:session }, this.config.JWT_ACCESS_SECRET, {
      algorithm:'HS256',subject:userId,issuer:'gameforge',audience:'gameforge-editor',expiresIn:'15m'
    });
  }
  async session(client,user) {
    const id=randomUUID();
    const refreshToken=id+'.'+randomBytes(48).toString('base64url');
    await this.accounts.newSession(client,id,user.id,this.hash(refreshToken),new Date(Date.now()+refreshLife));
    return {user:publicUser(user),accessToken:this.access(user.id,id),refreshToken};
  }
  async register(data) {
    const input = z.object({username,email,password}).parse(data);
    const hash = await bcrypt.hash(input.password,12);
    return transaction(this.pool,async client => this.session(client,await this.accounts.create(client,input,hash)));
  }
  async login(data) {
    const input=z.object({email,password:z.string().max(200)}).parse(data);
    const user=await this.accounts.byEmail(input.email);
    const passwordMatches=await bcrypt.compare(input.password,user?.password_hash ?? await this.dummyHash);
    if (!user || !user.password_hash || !passwordMatches) throw badLogin();
    return transaction(this.pool,async client => {
      if(!await this.accounts.verifyCredentialIsCurrent(client,user.id,user.password_hash)) throw badLogin();
      return this.session(client,user);
    });
  }
  async googleLogin(credential) {
    if(!this.googleClient||!this.config.GOOGLE_CLIENT_ID)throw new ApiError(503,'GOOGLE_SIGN_IN_DISABLED','Google sign-in is not configured on this server.');
    let profile;
    try {
      const ticket=await this.googleClient.verifyIdToken({idToken:credential,audience:this.config.GOOGLE_CLIENT_ID});
      profile=ticket.getPayload();
    } catch {
      throw new ApiError(401,'GOOGLE_CREDENTIAL_INVALID','Google could not verify this sign-in. Please try again.');
    }
    const emailAddress=typeof profile?.email==='string'?profile.email.trim().toLowerCase():'';
    if(typeof profile?.sub!=='string'||!profile.sub||profile.email_verified!==true||!z.string().email().safeParse(emailAddress).success){
      throw new ApiError(401,'GOOGLE_CREDENTIAL_INVALID','Google sign-in requires a verified email address.');
    }
    const rawName=typeof profile.name==='string'?profile.name:emailAddress.split('@')[0];
    const username=rawName.normalize('NFKC').replace(/[^\p{L}\p{N}_ .-]+/gu,' ').replace(/\s+/g,' ').trim().slice(0,48)||'Google creator';
    return transaction(this.pool,async client=>{
      const result=await this.accounts.googleAccount(client,{sub:profile.sub,email:emailAddress,username});
      if(result.conflict)throw new ApiError(409,'GOOGLE_ACCOUNT_CONFLICT','This email is linked to a different Google account. Sign in with that account first.');
      return this.session(client,result.user);
    });
  }
  async refresh(raw) {
    const id=raw?.split('.')[0];
    if (!z.string().uuid().safeParse(id).success || raw.length>256) throw denied();
    const next=id+'.'+randomBytes(48).toString('base64url');
    const row=await this.accounts.rotate(id,this.hash(raw),this.hash(next));
    if (!row) throw denied();
    const user=await this.accounts.byId(row.user_id);
    if (!user) throw denied();
    return {user:publicUser(user),accessToken:this.access(user.id,id),refreshToken:next};
  }
  async authenticate(bearer) {
    if (!bearer?.startsWith('Bearer ')) throw denied();
    let payload;
    try {
      payload=jwt.verify(bearer.slice(7),this.config.JWT_ACCESS_SECRET,{algorithms:['HS256'],issuer:'gameforge',audience:'gameforge-editor'});
    } catch { throw denied(); }
    if (!(await this.accounts.active(payload.sub,payload.sid))) throw denied();
    return payload.sub;
  }
  async me(id) {
    const user=await this.accounts.byId(id);
    if (!user) throw denied();
    return publicUser(user);
  }
  async changePassword(id,data) {
    const input=z.object({currentPassword:z.string().max(200).optional().default(''),newPassword:password}).parse(data);
    const user=await this.accounts.byId(id);
    if (!user || (user.password_hash?!(await bcrypt.compare(input.currentPassword,user.password_hash)):!!input.currentPassword)) throw badLogin();
    const nextHash=await bcrypt.hash(input.newPassword,12);
    return transaction(this.pool,async client=>{
      if (!(await this.accounts.changePassword(client,id,nextHash,user.password_hash))) throw denied();
      return this.session(client,{...user,password_hash:nextHash});
    });
  }
  passwordResetAvailable() {
    return Boolean(this.config.RESEND_API_KEY && this.config.RESEND_FROM);
  }
  async requestPasswordReset(data) {
    const input=z.object({email}).parse(data);
    if(!this.passwordResetAvailable())throw new ApiError(503,'PASSWORD_RESET_UNAVAILABLE','Password recovery is not enabled on this server.');
    const user=await this.accounts.byEmail(input.email);
    if(user?.password_hash) {
      const rawToken=randomBytes(32).toString('base64url');
      const tokenHash=this.hash('password-reset:'+rawToken);
      const expiresAt=new Date(Date.now()+resetTokenLife);
      await transaction(this.pool,client=>this.accounts.issuePasswordReset(client,user.id,tokenHash,expiresAt));
      const resetUrl=new URL('/reset-password',this.config.CLIENT_ORIGIN);
      resetUrl.searchParams.set('token',rawToken);
      try {
        await this.emailSender({to:user.email,username:user.username,resetUrl:resetUrl.href});
      } catch(error) {
        await this.accounts.deletePasswordReset(tokenHash);
        console.error('Password reset email delivery failed',error.status || error.name || 'unknown');
      }
    }
    return {message:'If a password-based GameForge account exists for that address, a reset link will arrive shortly.'};
  }
  async resetPassword(data) {
    const input=z.object({
      token:z.string().min(40).max(100),
      password,
      confirmPassword:z.string().max(72)
    }).refine(value=>value.password===value.confirmPassword,{path:['confirmPassword'],message:'Passwords do not match.'}).parse(data);
    const nextHash=await bcrypt.hash(input.password,12);
    const tokenHash=this.hash('password-reset:'+input.token);
    return transaction(this.pool,async client=>{
      const userId=await this.accounts.consumePasswordReset(client,tokenHash);
      if(!userId)throw new ApiError(400,'PASSWORD_RESET_INVALID','This reset link is invalid or expired. Request a new link.');
      const user=await this.accounts.byId(userId,client);
      if(!user?.password_hash || !await this.accounts.changePassword(client,userId,nextHash,user.password_hash)){
        throw new ApiError(400,'PASSWORD_RESET_INVALID','This reset link is invalid or expired. Request a new link.');
      }
      await this.accounts.clearPasswordResets(client,userId);
      return {message:'Password updated. Sign in with your new password.'};
    });
  }
  async delete(id,data) {
    const input=z.object({password:z.string().max(200).optional().default(''),confirm:z.literal('DELETE')}).parse(data);
    const user=await this.accounts.byId(id);
    if (!user || (user.password_hash?!(await bcrypt.compare(input.password,user.password_hash)):!!input.password) || !await this.accounts.remove(id,user.password_hash)) throw badLogin();
  }
}
