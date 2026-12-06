import { getPublishedContext } from '../server/src/infrastructure/published-context.js';
import { sendPlayPage } from '../server/src/presentation/play.js';

export default function handler(req,res) {
  const {config,published} = getPublishedContext();
  return sendPlayPage(req,res,published,config,req.query?.id || req.url?.split('?')[0]?.split('/').filter(Boolean).at(-1));
}
