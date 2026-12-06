import phaserUrl from 'phaser/dist/phaser.min.js?url';
import { textureUrl } from '../../../shared/game.js';
import { usedMedia } from './runtime.js';

export {phaserUrl};
export const sharedPhaserUrl = import.meta.env.VITE_SHARED_PHASER_URL;
let loading;
export async function loadPhaser() {
  if(window.Phaser)return window.Phaser;
  if(!loading)loading=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src=phaserUrl;script.async=true;
    script.onload=()=>window.Phaser?resolve(window.Phaser):reject(new Error('Phaser could not initialize.'));
    script.onerror=()=>{loading=null;script.remove();reject(new Error('The game engine failed to load.'));};document.head.append(script);
  });
  return loading;
}
export function mediaMap(project,assetUrls) {
  const urls={...assetUrls};
  for(const key of usedMedia(project).textures){const url=textureUrl(key);if(url)urls['texture:'+key]=url;}
  return urls;
}
