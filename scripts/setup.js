import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const here=new URL('../.env',import.meta.url);
if(!existsSync(here)){
 const sample=readFileSync(new URL('../.env.example',import.meta.url),'utf8');
 const generated=sample.replace(/^JWT_(ACCESS|REFRESH)_SECRET=.*$/gm,(_,kind)=>'JWT_'+kind+'_SECRET='+randomBytes(48).toString('hex'));
 writeFileSync(here,generated,{mode:0o600,flag:'wx'});
 console.log('Created .env with unique signing secrets. Configure your PostgreSQL connection strings before migration.');
}
const result=spawnSync(process.execPath,[process.env.npm_execpath,'install'],{stdio:'inherit'});
process.exitCode=result.status??1;
