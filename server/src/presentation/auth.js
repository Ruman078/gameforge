import { Router } from 'express';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { ApiError } from '../domain/errors.js';

export const requireAuth = auth => async (req,res,next) => {
  req.owner=await auth.authenticate(req.get('authorization'));
  next();
};
const cookieName='gf_refresh';
function refreshCookie(req) {
  return (req.headers.cookie ?? '').split(';').map(value=>value.trim()).find(value=>value.startsWith(cookieName+'='))?.slice(cookieName.length+1);
}
function cookieIntent(req,res,next) {
  if (req.get('X-GameForge-Request')!=='1') throw new ApiError(403,'REQUEST_INTENT','The refresh request is missing its intent header.');
  next();
}
export function authRoutes(auth,config) {
  const router=Router(), protectedRoute=requireAuth(auth);
  const options={httpOnly:true,secure:config.NODE_ENV==='production',sameSite:'strict',path:'/api'};
  const throttled=rateLimit({windowMs:15*60000,limit:45,standardHeaders:'draft-7',legacyHeaders:false,message:{error:{code:'RATE_LIMITED',message:'Too many sign-in attempts. Try again later.'}}});
  const recoveryRequestLimited=rateLimit({windowMs:15*60000,limit:5,standardHeaders:'draft-7',legacyHeaders:false,message:{error:{code:'RATE_LIMITED',message:'Too many reset link requests. Try again later.'}}});
  const recoveryConfirmLimited=rateLimit({windowMs:15*60000,limit:5,standardHeaders:'draft-7',legacyHeaders:false,message:{error:{code:'RATE_LIMITED',message:'Too many password reset attempts. Try again later.'}}});
  function reply(res,{refreshToken,...result},status=200) {
    res.cookie(cookieName,refreshToken,{...options,maxAge:7*86400000});
    res.status(status).json(result);
  }
  router.post('/register',throttled,async(req,res)=>reply(res,await auth.register(req.body),201));
  router.post('/login',throttled,async(req,res)=>reply(res,await auth.login(req.body)));
  router.get('/password-reset/status',(req,res)=>res.json({enabled:auth.passwordResetAvailable()}));
  router.post('/password-reset',recoveryRequestLimited,async(req,res)=>res.status(202).json(await auth.requestPasswordReset(req.body)));
  router.post('/password-reset/confirm',recoveryConfirmLimited,async(req,res)=>res.json(await auth.resetPassword(req.body)));
  router.post('/google',throttled,async(req,res)=>reply(res,await auth.googleLogin(z.object({credential:z.string().min(32).max(8192)}).parse(req.body).credential)));
  router.post('/refresh',cookieIntent,async(req,res)=>{
    const token=refreshCookie(req);
    // A guest has no session to restore. Keep that normal case out of the
    // browser's failed-request console while still rejecting stale tokens.
    if(!token)return res.sendStatus(204);
    return reply(res,await auth.refresh(token));
  });
  router.post('/logout',cookieIntent,async(req,res)=>{
    const token=refreshCookie(req);
    if(token) await auth.accounts.revoke(auth.hash(token));
    res.clearCookie(cookieName,options).sendStatus(204);
  });
  router.get('/me',protectedRoute,async(req,res)=>res.json({user:await auth.me(req.owner)}));
  router.patch('/password',protectedRoute,throttled,async(req,res)=>reply(res,await auth.changePassword(req.owner,req.body)));
  router.delete('/account',protectedRoute,async(req,res)=>{
    await auth.delete(req.owner,req.body);
    res.clearCookie(cookieName,options).sendStatus(204);
  });
  router.get('/preferences',protectedRoute,async(req,res)=>res.json({preferences:await auth.accounts.preferences(req.owner)}));
  router.patch('/preferences',protectedRoute,async(req,res)=>{
    const {preferences}=z.object({preferences:z.record(z.unknown()).refine(p=>JSON.stringify(p).length<=16000)}).parse(req.body);
    res.json({preferences:await auth.accounts.updatePreferences(req.owner,preferences)});
  });
  return router;
}
