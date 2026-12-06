import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendPasswordResetEmail } from '../src/infrastructure/email.js';

test('Resend receives the configured sender and escaped reset link content',async()=>{
  let sentRequest;
  await sendPasswordResetEmail({
    apiKey:'test-key',
    from:'GameForge <noreply@example.test>',
    to:'creator@example.test',
    username:'<Creator>',
    resetUrl:'https://gameforge.example/reset-password?token=abc&next=1',
    fetchImpl:async(url,options)=>{
      sentRequest={url,options};
      return {ok:true};
    }
  });
  assert.equal(sentRequest.url,'https://api.resend.com/emails');
  assert.equal(sentRequest.options.headers.Authorization,'Bearer test-key');
  const body=JSON.parse(sentRequest.options.body);
  assert.equal(body.from,'GameForge <noreply@example.test>');
  assert.deepEqual(body.to,['creator@example.test']);
  assert.match(body.html,/&lt;Creator&gt;/);
  assert.match(body.html,/token=abc&amp;next=1/);
  assert.match(body.text,/token=abc&next=1/);
});

test('Resend delivery errors propagate to the recovery service',async()=>{
  await assert.rejects(
    sendPasswordResetEmail({
      apiKey:'test-key',from:'GameForge <noreply@example.test>',to:'creator@example.test',username:'Creator',resetUrl:'https://gameforge.example/reset-password?token=abc',
      fetchImpl:async()=>({ok:false,status:422})
    }),
    error=>error.status===422
  );
});
