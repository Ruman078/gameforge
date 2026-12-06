import { getPublishedContext } from '../server/src/infrastructure/published-context.js';
import { sendPlayGame } from '../server/src/presentation/play.js';

export default function handler(req,res) {
  const {published} = getPublishedContext();
  return sendPlayGame(req,res,published,req.query?.id);
}
