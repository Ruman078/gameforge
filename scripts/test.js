import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
const files=['server/tests','tests'].flatMap(dir=>readdirSync(dir).filter(f=>f.endsWith('.test.js')).map(f=>dir+'/'+f));
const result=spawnSync(process.execPath,['--test',...files],{stdio:'inherit'});
process.exitCode=result.status??1;
