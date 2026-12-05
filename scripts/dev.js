import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const server = spawn(process.execPath, ['--watch','server/src/server.js'], { cwd:root, stdio:'inherit' });
const client = spawn(process.execPath, [fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url)), '--host', 'localhost','--strictPort'], { cwd:fileURLToPath(new URL('../client/',import.meta.url)), stdio:'inherit' });
function stop(){server.kill();client.kill();}
process.once('SIGINT',stop);process.once('SIGTERM',stop);
for(const child of [server,client]) child.on('exit',code=>{stop();process.exitCode=code||0;});
