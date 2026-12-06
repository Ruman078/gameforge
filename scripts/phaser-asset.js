import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHASER_VERSION, SHARED_PHASER_ASSET_PATH } from '../shared/runtime.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'client', 'package.json'), 'utf8'));
export const phaserVersion = packageJson.dependencies.phaser;
if (phaserVersion !== PHASER_VERSION) throw new Error(`Update shared/runtime.js after changing Phaser from ${PHASER_VERSION} to ${phaserVersion}.`);
export const sharedPhaserAssetPath = SHARED_PHASER_ASSET_PATH;
export const sharedPhaserSourcePath = path.join(rootDir, 'node_modules', 'phaser', 'dist', 'phaser.min.js');
