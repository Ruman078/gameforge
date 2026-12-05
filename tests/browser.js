import {chromium} from 'playwright';
import {existsSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
export async function browser() {
  let exe=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  if(!exe && !existsSync(chromium.executablePath()) && process.platform==='win32'){
    const base=join(process.env.LOCALAPPDATA,'ms-playwright');
    if(existsSync(base))exe=readdirSync(base).filter(d=>/^chromium_headless_shell-\d+$/.test(d)).sort().reverse()
      .map(d=>join(base,d,'chrome-headless-shell-win64','chrome-headless-shell.exe')).find(existsSync);
  }
  return chromium.launch({headless:true,executablePath:exe,args:['--disable-gpu','--disable-dev-shm-usage']});
}
export async function observePhaser(page){
  // Capture the real game instance without adding a debug interface to shipped code.
  await page.addInitScript(()=>{
    let phaser;
    Object.defineProperty(window,'Phaser',{configurable:true,get:()=>phaser,set:value=>{
      phaser=value;const Game=value.Game;
      value.Game=class extends Game{constructor(...args){super(...args);window.acceptanceGame=this;}};
    }});
  });
}
