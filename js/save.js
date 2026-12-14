// Save data: three slots in localStorage. Progress is per level (collected gem slots, rescued Elders, secrets,
// missions) plus per-slot collections (lost dragons, cosmetics, hint counters).
import { newMilestone, milestonesReached } from './rules.js';

const KEY = 'spacedrake.save.v1';     // storage key (unchanged); `version` inside the blob says which layout it is
export const SAVE_VERSION = 2;
const store = typeof localStorage !== 'undefined' ? localStorage : null;
const newCosmetic = () => ({ skin: 'teal', flame: 'fire' });
const blank = () => ({ levels: {}, totals: { gems: 0, elders: 0, sunstones: 0, done: [] }, settings: { cozy: true }, created: Date.now(), playtime: 0, hubPos: null, dragons: [], hints: {}, cosmetic: newCosmetic(), unlocked: [] });
const blankLevel = () => ({ gemSlots: [], elders: [], done: false, gems: 0, gemsTotal: 0, time: 0, sunstones: [], secrets: [], missions: [] });

export function recount(slot) {
  const t = { gems: 0, elders: 0, sunstones: 0, done: [] };
  for (const [id, r] of Object.entries(slot.levels || {})) { if (r.done) t.done.push(id); t.gems += r.gems || 0; t.elders += (r.elders || []).length; t.sunstones += (r.sunstones || []).length; }
  slot.totals = t;
  return t;
}

// Bring any older save up to the current layout. Pure: returns the same object, upgraded.
//   v1 -> v2: every level's gems were re-laid (fewer, spread out, worth more), so a saved list of collected gem
//   indices would point at the wrong gems and the totals would be impossible. Per-level gem progress is reset.
//   Elders, Sunstones, finished levels, the hub you were in, difficulty, settings and play time are all kept.
export function migrate(data) {
  const from = data.version || 1;
  if (from < 2) {
    for (const s of data.slots || []) {
      if (!s) continue;
      for (const r of Object.values(s.levels || {})) { r.gemSlots = []; r.gems = 0; r.gemsTotal = 0; delete r.gemRev; r.secrets = r.secrets || []; r.missions = r.missions || []; r.elders = r.elders || []; r.sunstones = r.sunstones || []; }
      s.dragons = s.dragons || []; s.hints = s.hints || {}; s.cosmetic = s.cosmetic || newCosmetic(); s.unlocked = s.unlocked || [];
      recount(s);
    }
    data.migratedFrom = from;
  }
  // fill anything a newer field might be missing (also heals hand-edited or partly written saves)
  for (const s of data.slots || []) {
    if (!s) continue;
    s.levels = s.levels || {}; s.settings = s.settings || { cozy: true };
    s.dragons = [...new Set(s.dragons || [])]; s.hints = s.hints || {}; s.cosmetic = s.cosmetic || newCosmetic(); s.unlocked = s.unlocked || [];
    if (!s.totals || !s.totals.done) recount(s);
  }
  data.version = SAVE_VERSION;
  return data;
}

let data = { version: SAVE_VERSION, slots: [null, null, null], last: 0, settings: { sens: 1, invertY: false, hudScale: 1, volume: 0.7, music: 0.6, rumble: true, glideToggle: false, bindings: null, showKills: true } };
try {
  const raw = store && store.getItem(KEY);
  if (raw) {
    const old = JSON.parse(raw);
    if ((old.version || 1) < SAVE_VERSION) { try { store.setItem(KEY + '.bak', raw); } catch (e) { /* no room for a backup */ } }
    data = Object.assign(data, migrate(old));
    data.settings = Object.assign({ sens: 1, invertY: false, hudScale: 1, volume: 0.7, music: 0.6, rumble: true, glideToggle: false, bindings: null, showKills: true }, data.settings);
  }
} catch (e) { /* private mode or a damaged save: start clean */ }
const persist = () => { try { if (store) store.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignore */ } };
if (data.migratedFrom) persist();

export const Save = {
  slot: 0, cur: null,
  get settings() { return data.settings; },
  get migratedFrom() { return data.migratedFrom || 0; },
  clearMigrated() { delete data.migratedFrom; persist(); },
  lastSlot() { return data.last || 0; },
  saveSettings() { persist(); },
  slots() { return data.slots; },
  start(i, fresh = false) {
    this.slot = i;
    if (fresh || !data.slots[i]) data.slots[i] = blank();
    this.cur = data.slots[i]; data.last = i; persist();
    return this.cur;
  },
  erase(i) { data.slots[i] = null; persist(); },
  flush() { if (this.cur) { data.slots[this.slot] = this.cur; persist(); } },
  level(id) { return Object.assign(blankLevel(), this.cur && this.cur.levels[id]); },
  commitLevel(id, rec) {
    if (!this.cur) return;
    this.cur.levels[id] = rec;
    this.recount(); this.flush();
  },
  recount() { return recount(this.cur); },
  totals() { return this.cur ? this.cur.totals : { gems: 0, elders: 0, sunstones: 0, done: [] }; },
  summarize(i) {
    const s = data.slots[i]; if (!s) return null;
    return { gems: s.totals.gems, elders: s.totals.elders, sunstones: s.totals.sunstones, playtime: s.playtime, dragons: (s.dragons || []).length };
  },
  // ---- lost dragons (per slot, across all levels)
  dragons() { return this.cur ? this.cur.dragons : []; },
  hasDragon(id) { return this.dragons().includes(id); },
  // returns the milestone this rescue reached, if any
  addDragon(id) {
    if (!this.cur || this.cur.dragons.includes(id)) return null;
    const before = this.cur.dragons.length; this.cur.dragons.push(id);
    const m = newMilestone(before, this.cur.dragons.length);
    if (m && !this.cur.unlocked.includes(m.id)) this.cur.unlocked.push(m.id);
    this.flush();
    return m;
  },
  unlocked() { if (!this.cur) return []; return [...new Set([...this.cur.unlocked, ...milestonesReached(this.cur.dragons.length).map((m) => m.id)])]; },
  cosmetic() { return (this.cur && this.cur.cosmetic) || newCosmetic(); },
  setCosmetic(k, v) { if (this.cur) { this.cur.cosmetic[k] = v; this.flush(); } },
  hints() { return this.cur ? this.cur.hints : {}; },
  // test hook: run a blob through the same path as a real load
  _load(blob) { data = Object.assign({ slots: [null, null, null], last: 0, settings: {} }, migrate(blob)); this.cur = null; return data; },
};
