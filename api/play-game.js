import { getPublishedContext } from '../server/src/infrastructure/published-context.js';
import { sendPlayGame } from '../server/src/presentation/play.js';

export default function handler(req,res) {
  const {published} = getPublishedContext();
  const pathId = req.url?.split('?')[0]?.split('/').filter(Boolean).at(-2);
  return sendPlayGame(req,res,published,req.query?.id || pathId);
}
