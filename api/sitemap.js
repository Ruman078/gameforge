import { getPublishedContext } from '../server/src/infrastructure/published-context.js';
import { sendSitemap } from '../server/src/presentation/play.js';

export default function handler(req,res) {
  const {config,published} = getPublishedContext();
  return sendSitemap(req,res,published,config);
}
