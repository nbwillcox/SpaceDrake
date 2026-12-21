// The one place the game asks for art. Each factory tries the high-detail model first and falls back to the procedural
// version of the same object, so a missing or half-downloaded model never leaves a hole in a level.
import * as Old from './props.js';
import * as HD from './hd.js';
import { createDragon as oldDragon, SKINS, FLAMES, UNLOCKS } from './dragon.js';
import { makeEnemy as oldEnemy } from './enemies.js';
import * as OldBoss from './bosses.js';
import { makeStruct as oldStruct } from './structs.js';
import { buildBridges as oldBridges } from './bridges.js';
import { buildTerrainMesh as oldTerrain, buildBoxMeshes as oldBoxes } from './terrain.js';
import { buildDecor as oldDecor } from './decor.js';
import { hdStruct, hdBridges, hdBoxes } from '../gfx/struct.js';
import { hdTerrain } from '../gfx/terrain.js';
import { hdDecor } from '../gfx/decor.js';
import { hdDragon, hdEnemy, hdYoungDragon, hdBoss } from './chars.js';

const safe = (fn, a) => { if (!fn) return null; try { return fn(...a); } catch (e) { console.warn('hd art', fn.name, e); return null; } };
export const Props = Object.assign({}, Old);
for (const k of Object.keys(Old)) if (typeof Old[k] === 'function' && typeof HD[k] === 'function') Props[k] = (...a) => safe(HD[k], a) || Old[k](...a);
Props.makeEnemy = (kind) => safe(hdEnemy, [kind]) || oldEnemy(kind);
Props.makeYoungDragon = (s) => safe(hdYoungDragon, [s]) || Old.makeYoungDragon(s);

export const createDragon = (skin) => safe(hdDragon, [skin]) || oldDragon(skin);
export const makeStruct = (...a) => safe(hdStruct, a) || oldStruct(...a);
export const buildBridges = (spec, color) => safe(hdBridges, [spec]) || oldBridges(spec, color);
export const buildTerrain = (world, theme, look, spec) => safe(hdTerrain, [world, theme, look, spec]) || oldTerrain(world, theme);
export function buildBoxes(world, group) { const rest = safe(hdBoxes, [world, group]); if (!rest) return oldBoxes(world, group); if (rest.length) oldBoxes({ boxes: rest }, group); return null; }
export const buildDecor = (spec, theme, look) => safe(hdDecor, [spec, theme, look]) || oldDecor(spec, theme);
const boss = (name, old) => () => safe(hdBoss, [name]) || old();
export const buildSmith = boss('smith', OldBoss.buildSmith), buildRoc = boss('roc', OldBoss.buildRoc), buildGlowmaw = boss('glowmaw', OldBoss.buildGlowmaw), buildQueen = boss('queen', OldBoss.buildQueen), buildGloam = boss('gloam', OldBoss.buildGloam), buildGolemArt = boss('golem', OldBoss.buildGolemArt);
export { SKINS, FLAMES, UNLOCKS };
