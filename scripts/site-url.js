const LOCAL_ORIGIN = 'http://localhost:5173';

export function getSiteUrl(env = process.env) {
  const configured = env.SITE_URL?.trim();
  const vercelHost = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
  const candidate = configured || (vercelHost ? `https://${vercelHost}` : LOCAL_ORIGIN);
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('SITE_URL must be a valid absolute URL, such as https://gameforge.example.');
  }
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error('SITE_URL must use HTTP or HTTPS and must not contain credentials.');
  }
  const isLocal = ['localhost', '127.0.0.1', '::1'].includes(parsed.hostname);
  if ((env.VERCEL_ENV === 'production' || (env.NODE_ENV === 'production' && !isLocal)) && parsed.protocol !== 'https:') {
    throw new Error('SITE_URL must use HTTPS in production.');
  }
  if (env.VERCEL_ENV === 'production' && isLocal) {
    throw new Error('Set SITE_URL to the production domain in Vercel before building.');
  }
  return parsed.origin;
}
