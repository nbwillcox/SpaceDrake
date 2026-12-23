// Gameplay layer: gems, wood and metal things, puzzles, missions, secrets, lost dragons, enemies, Wick, checkpoints, Elders.
// The rules themselves (what a verb does to a material, trigger groups, missions) live in rules.js and are unit-tested.
import * as THREE from 'three';
import { P } from './controller.js';
import { Props, makeStruct } from './art/all.js';
import { GolemBoss } from './boss_golem.js';
import { Boss, BOSSES } from './boss.js';
import { MATERIAL, BARRIER_MAT, BURN_TIME, strike, hintFor, Groups, Mission, gemRev } from './rules.js';
import { ENEMY, spawnEnemy, updateEnemy, moveOn } from './foes.js';
import { DRAGON } from './dragons.js';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function needText(n, cozy) { return n.elders ? `${cozy ? Math.ceil(n.elders * 0.75) : n.elders} Elders` : n.gems ? `${n.gems} gems` : n.done ? 'Defeat the guardian' : n.dragons ? `${n.dragons} lost dragons` : ''; }
export const WICK_COLORS = [0x000000, 0xcfe9ff, 0xff9a3c, 0xffd860];

const BREAKABLE = { crate: Props.makeCrate, barrel: Props.makeBarrel, hay: Props.makeHay, steelcrate: Props.makeSteelCrate, vase: Props.makeVase };
const TRIGGERS = new Set(['brazier', 'lever', 'bell', 'rope']);
// how far away (m, from the camera) each small thing is still drawn; kinds not listed (platforms, gates, walls) always are
const CULL = { crate: 70, barrel: 70, hay: 70, steelcrate: 70, vase: 70, chest: 80, ironchest: 80, keg: 70, fuse: 70, rope: 70, lever: 80, bell: 80, brazier: 100, moth: 60, part: 70, enemy: 80, thief: 80, elder: 90, giver: 90, sign: 70, lantern: 95, nest: 80, spring: 90, cage: 80, dragon: 100, wooly: 80, stall: 100, sunstone: 100, catapult: 120, weight: 110 };
const TRIG_WORD = { brazier: 'lit', lever: 'thrown', bell: 'bells rung', rope: 'ropes burnt' };
const e_party = (n) => (n >= 30 ? 'All thirty lost dragons are home. Thank you, Cinder!' : `Dragonroost! ${n} little dragons are home.`);
const MISS_TEXT = { time: 'Out of time! Have another go whenever you like.', rival: 'Zip got there first. Touch the start ring to race again!' };

export class Game {
  constructor({ scene, world, spec, settings, prog, totals, hints, dragons }) {
    this.scene = scene; this.world = world; this.spec = spec;
    this.prog = prog || { gemSlots: [], elders: [] };
    this.totals = totals || { gems: 0, elders: 0, sunstones: 0 };
    this.hints = hints || {}; this.owned = new Set(dragons || []); this.newDragons = [];
    this.collected = new Set();
    this.eldersFound = new Set(this.prog.elders || []);
    this.secretsFound = new Set(this.prog.secrets || []); this.missionsDone = new Set(this.prog.missions || []);
    this.pending = []; this.boss = null; this.bossDefeated = false;
    this.elderCount = 0; this.finished = false; this.exitT = 0; this.safeT = 0;
    this.settings = settings || { cozy: true };
    this.ez = this.settings.cozy ? { wind: 1.5, rec: 1.4, bolt: 0.8 } : { wind: 1, rec: 1, bolt: 1 };   // Cozy: slower wind-ups, longer rests
    this.group = new THREE.Group(); scene.add(this.group);
    this.events = [];
    this.time = 0;
    this.hpMax = 3;
    this.sunFound = new Set((prog && prog.sunstones) || []);
    this.startHp = this.settings.cozy ? 2 : 1;
    this.state = { sunstones: 0, sunstoneTotal: 0, gems: 0, gemsTotal: 0, hp: this.startHp, lives: this.settings.cozy ? Infinity : 3, elders: 0, eldersTotal: 0, deaths: 0, enemies: 0, kills: 0, secrets: 0, secretsTotal: 0, dragons: 0, dragonsTotal: 0, mission: null };
    this.invuln = 1.5; this.dying = 0; this.fade = 0; this.respawnAt = 0; this.cine = 0;
    this.toastText = ''; this.toastT = 0;
    this.gems = []; this.things = []; this.bolts = []; this.byId = {}; this.trails = []; this.crumbles = [];
    this.groups = new Groups(); this.missions = {}; this.mList = []; this.focusM = null; this.tips = {};
    this.checkpoint = { x: spec.spawn[0], y: spec.spawn[1], z: spec.spawn[2], yaw: spec.spawn[3] };
    this.safe = { x: spec.spawn[0], y: spec.spawn[1], z: spec.spawn[2], yaw: spec.spawn[3] };
    this.safeSpots = [[spec.spawn[0], spec.spawn[2]]]; this.playerSafe = true; this.view = null;
    this.noLife = false; this.liqTarget = null; this.liqBase = spec.liquid ? spec.liquid.y : 0;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3(); this._c = new THREE.Color();
    this._g = {};
    this.wick = Props.makeWick(); this.group.add(this.wick); this.wickA = 0; this.wickGo = null;
    this._build();
  }

  gy(x, z, y = 999) { return this.world.groundAt(x, z, y, 0.4, this._g).y; }

  _newGem(x, y, z, v, state = 1) {
    const g = { x, y, z, v, state, vx: 0, vy: 0, vz: 0, t: 0, phase: Math.random() * TAU, slot: this.gems.length, delay: 0 };
    this.gems.push(g); this.state.gemsTotal += v;
    return g;
  }

  _build() {
    const cozy = this.settings.cozy;
    const ents = (this.spec.entities || []).filter((e) => !(cozy && e.classic) && !(!cozy && e.cozy));
    for (const def of this.spec.missions || []) { const Q = { M: new Mission(def, this.missionsDone.has(def.id)), def, things: [], giver: null, pen: null, rival: null, next: 0, wave: -1, carry: false }; this.missions[def.id] = Q; this.mList.push(Q); }
    let cap = 0;
    for (const e of ents) cap += e.t === 'gem' ? 1 : (e.gems ? e.gems.length : 0) + ((e.t === 'enemy' || e.t === 'thief') ? (e.drop || ENEMY[e.kind || 'thief'].drop).length : 0) + (e.t === 'nest' ? 2 : 0);
    this.gemMesh = Props.makeGemInstances(cap + 16); this.group.add(this.gemMesh);
    // where everything stands, worked out before any door or thicket is up: what is hidden in a thicket is in it, not on top of it
    this._floor = new Map(); for (const e of ents) if (e.x !== undefined && e.y === undefined) this._floor.set(e, this.gy(e.x, e.z));
    for (const e of ents) this._spawn(e);
    this._floor = null;
    // saved gem indices only count if they were saved against this exact layout
    this.rev = gemRev(this.gems);
    if (this.prog.gemRev === this.rev) for (const s of this.prog.gemSlots || []) { const g = this.gems[s]; if (g) { this.collected.add(s); g.state = 0; g.saved = true; this.state.gems += g.v; } }
    this.gemMesh.count = this.gems.length;
    for (const g of this.gems) { this._c.setHex(Props.GEM_COLORS[g.v] || 0xffffff); this.gemMesh.setColorAt(g.slot, this._c); }
    if (this.gemMesh.instanceColor) this.gemMesh.instanceColor.needsUpdate = true;
    // missions: totals from what was placed
    for (const Q of this.mList) {
      const M = Q.M, k = M.kind, n = (f) => Q.things.filter(f).length;
      if (!Q.def.total) M.total = k === 'beacons' ? n((t) => t.kind === 'brazier') : k === 'bells' ? n((t) => t.kind === 'bell') : (k === 'camp' || k === 'arena') ? n((t) => t.kind === 'enemy' || t.kind === 'nest') : k === 'collect' ? n((t) => t.kind === 'part') : k === 'herd' ? n((t) => t.kind === 'wooly') : k === 'rings' ? n((t) => t.kind === 'ring') : k === 'return' ? 1 + n((t) => t.kind === 'stall') : 1;
      if (M.wasDone) { M.count = M.total; this.fire('mission:' + M.id, null, true); }
    }
    // a visible trail of rune studs from every trigger to what it opens
    for (const G of Object.values(this.groups.g)) {
      const tg = G.targets.filter((t) => t.x !== undefined);
      if (!tg.length) continue;
      for (const tr of G.triggers) {
        if (tr.kind === 'chest' || tr.kind === 'ironchest' || tr.e.trail === false) continue;
        let best = tg[0], bd = 1e9; for (const t of tg) { const d = Math.hypot(t.x - tr.x, t.z - tr.z); if (d < bd) { bd = d; best = t; } }
        if (bd < 4 || bd > 140) continue;
        const pts = [], n = Math.round(bd / 1.5);
        for (let i = 2; i < n; i++) { const f = i / n, x = tr.x + (best.x - tr.x) * f, z = tr.z + (best.z - tr.z) * f, y = this.gy(x, z); if (this.world.liquid && y < this.world.liquid.y) continue; pts.push([x, y, z]); }
        if (pts.length) { tr.trail = Props.makeLinkTrail(pts); this.group.add(tr.trail); this.trails.push(tr.trail); }
      }
    }
    for (const b of this.world.boxes) if (b.crumble) this.crumbles.push(b);
  }

  _spawn(e) {
    const w = this.world, floor = this._floor && this._floor.get(e);
    if (e.t === 'thief') e = Object.assign({}, e, { t: 'enemy', kind: 'thief' });
    if (e.t === 'golem') { this.things.push(new GolemBoss(this, e)); return null; }
    if (e.t === 'boss') { this.things.push(new Boss(this, e, BOSSES[e.boss])); return null; }
    if (e.t === 'ending') { this.events.push({ type: 'ending' }); this.finished = true; return null; }
    if (e.t === 'gem') { const y = e.y !== undefined ? e.y : (floor !== undefined ? floor : this.gy(e.x, e.z)) + 0.65; this._newGem(e.x, y, e.z, e.v || 1, 1); return null; }
    if (e.t === 'dragon') { this.state.dragonsTotal++; if (this.owned.has(e.id)) { this.state.dragons++; return null; } }
    const y = e.y !== undefined ? e.y : floor !== undefined ? floor : this.gy(e.x, e.z);
    const th = { kind: e.t, x: e.x, y, z: e.z, alive: true, r: 0.6, ry: e.yaw || 0, drops: [], id: e.id, m: e.m, e, mat: MATERIAL[e.t] };
    const drops = (list, dy = 0.5) => { for (const v of list || []) th.drops.push(this._newGem(e.x, y + dy, e.z, v, 0)); };
    const boxOf = (w0, h0, d0, yb = y - 0.5) => ({ min: [e.x - w0 / 2, yb, e.z - d0 / 2], max: [e.x + w0 / 2, y + h0, e.z + d0 / 2] });
    switch (e.t) {
      case 'crate': case 'barrel': case 'hay': case 'steelcrate': case 'vase':
        th.mesh = BREAKABLE[e.t](); th.r = e.t === 'hay' ? 0.75 : 0.6; drops(e.gems); break;
      case 'chest': th.mesh = Props.makeChest(); th.r = 0.8; drops(e.gems); break;
      case 'ironchest': th.mesh = Props.makeIronChest(); th.r = 0.85; drops(e.gems); break;
      case 'keg': th.mesh = Props.makeKeg(); th.r = 0.6; th.blastR = e.r || 5; th.fuseT = 0; break;
      case 'fuse': {
        th.pts = e.pts.map(([x, z]) => [x, this.gy(x, z), z]); th.x = th.pts[0][0]; th.y = th.pts[0][1]; th.z = th.pts[0][2];
        th.mesh = Props.makeFuse(th.pts); th.len = th.mesh.userData.length; th.u = -1; th.to = e.to; th.r = 0.8; th.abs = true; break;
      }
      case 'enemy': {
        spawnEnemy(this, e, th); drops(e.drop || th.def.drop);
        if (e.kind === 'thief') {
          th.sunId = e.sunstone;
          if (e.sunstone !== undefined) { this.state.sunstoneTotal++; if (this.sunFound.has(e.sunstone)) { th.alive = false; th.mesh.visible = false; this.state.sunstones++; } }
        } else if (!e.minion) this.state.enemies++;
        break;
      }
      case 'nest': th.mesh = Props.makeBroodPot(); th.r = 1.0; th.mat = 'metal'; th.cool = 4; th.brood = []; th.puff = 0; this.state.enemies++; drops(e.gems || [5, 5]); break;
      case 'sunstone': {
        th.id = e.id; th.r = 1.2; th.mesh = Props.makeSunstone(); th.y = y + (e.h === undefined ? 1.1 : e.h); th.bob = Math.random() * 6;
        this.state.sunstoneTotal++;
        if (this.sunFound.has(e.id)) { th.alive = false; th.mesh.visible = false; this.state.sunstones++; }
        break;
      }
      case 'vent': th.r = e.r || 2; th.h = e.h || 12; th.power = e.power || 8; th.pulse = e.pulse; th.mesh = Props.makeVent(th.r, th.h); break;
      case 'spring': th.r = e.skin === 'mushroom' ? 1.15 : e.skin === 'awning' ? 1.2 : 0.95; th.power = e.power || 19; th.mesh = e.skin === 'mushroom' ? Props.makeMushroomPad(e.color) : e.skin === 'awning' ? Props.makeAwning(e.color) : Props.makeSpring(); th.top = e.skin === 'mushroom' ? 1.2 : e.skin === 'awning' ? 1.05 : 0.9; th.sq = 0; break;
      case 'barrier': {
        th.w = e.w || 3; th.hh = e.h || 3; th.d = e.d || 1.2; th.by = e.by || 'charge'; th.mat = BARRIER_MAT[th.by]; th.flat = !!e.flat;
        th.r = Math.max(th.w, th.d) / 2 + 0.5;
        if (th.flat) { th.hh = 0.3; th.mesh = new THREE.Group(); const lid = makeStruct(th.w, 0.3, th.d, th.by === 'flame' ? 'wood' : th.by === 'charge' ? 'metal' : 'stone', 3); lid.position.y = -0.15; th.mesh.add(lid); if (th.by === 'flame') { const f = Props.flameMark(3); f.rotation.x = -Math.PI / 2; f.position.y = 0.06; th.mesh.add(f); } th.boxDef = { min: [e.x - th.w / 2, y - 0.3, e.z - th.d / 2], max: [e.x + th.w / 2, y, e.z + th.d / 2] }; }
        else { th.mesh = Props.makeBarrier(th.w, th.hh, th.d, th.by, e.skin); th.boxDef = boxOf(th.w, th.hh, th.d); }
        drops(e.gems, 1);
        break;
      }
      case 'gate': th.w = e.w || 4; th.hh = e.h || 3.2; th.d = e.d || 0.5; th.open = 0; th.mesh = Props.makeGate(th.w, th.hh, th.d); th.boxDef = boxOf(th.w, th.hh, th.d); th.r = Math.max(th.w, th.d) / 2 + 0.5; break;
      case 'brazier': th.r = 0.9; th.lit = false; th.mesh = e.skin === 'crystal' ? Props.makeCrystalLamp() : e.skin === 'lantern' ? Props.makeMarketLantern() : Props.makeBrazier(); break;
      case 'lever': th.r = 1.0; th.k = 0; th.mesh = Props.makeLever(e.skin); break;
      case 'bell': th.r = 1.1; th.mesh = Props.makeBell(); break;
      case 'rope': th.r = 0.8; th.burnK = 0.6; th.mesh = Props.makeRopeTie(e.dx || 0, e.dz === undefined ? -1 : e.dz, e.len || 4); break;
      case 'cage': th.r = (e.r || 1.1) + 0.3; th.mesh = Props.makeCage(e.r || 1.1); drops(e.gems, 0.8); break;
      case 'weight': th.k = 0; th.breaks = e.breaks; th.mesh = Props.makeWeight(e.h || 5); break;
      // a siege engine: slack until its rope (e.rope) is tied on, then it throws its keg at `breaks` when its group fires
      case 'catapult': th.k = 1; th.fly = -1; th.r = 2.6; th.breaks = e.breaks; th.mesh = Props.makeCatapult(); th.mesh.userData.swing(1); th.mesh.userData.load.visible = false; th.shot = Props.makeKeg(); th.shot.visible = false; this.group.add(th.shot); break;
      case 'plat': {
        const pw = e.w || 4, pd = e.d || 4, ph = e.h || 0.5; th.y = e.y;
        th.mesh = makeStruct(pw, ph, pd, e.skin || 'wood', ((e.x * 7 + e.z) | 0) + 1, e.color);
        if (e.conv) { th.arrows = Props.makeConveyorArrows(pw, pd, e.conv[0], e.conv[1]); th.arrows.position.y = ph / 2 + 0.04; th.mesh.add(th.arrows); }
        th.boxDef = { min: [e.x - pw / 2, e.y - ph, e.z - pd / 2], max: [e.x + pw / 2, e.y, e.z + pd / 2], move: e.move, conv: e.conv, crumble: e.crumble };
        th.center = [e.x, e.y - ph / 2, e.z]; th.r = Math.max(pw, pd);
        break;
      }
      case 'tide': case 'turn': case 'smash': th.mesh = new THREE.Group(); break;   // pure targets: they only act when their group fires
      case 'beam': { // a shaft of light between two points: scenery that appears when its group fires
        const dxb = e.x1 - e.x, dzb = e.z1 - e.z, lb = Math.hypot(dxb, dzb); th.mesh = new THREE.Group();
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, lb, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: e.color || 0xbff4ff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
        m.position.set(dxb / 2, 0, dzb / 2); m.rotation.y = Math.atan2(dxb, dzb); th.mesh.add(m); th.beamMat = m.material; break;
      }
      case 'glow': { th.mesh = new THREE.Group(); const sp = Props.glow(e.color || 0xfff2c0, e.size || 14, e.opacity || 0.55); sp.material.fog = false; th.mesh.add(sp); th.glow = sp; th.y = e.y; break; }   // a far light that shows through fog and dark
      case 'wheel': th.mesh = Props.makeWheel(e.r || 5, e.w || 5); th.period = e.period || 16; th.phase = e.phase || 0; break;   // scenery that turns with the paddles
      case 'party': th.mesh = new THREE.Group(); th.cool = 1.5; th.r = e.r || 30; break;
      case 'gust': th.r = e.r || 6; th.h = e.h || 14; th.dx = e.dx === undefined ? 1 : e.dx; th.dz = e.dz || 0; th.force = e.force || 26; th.mesh = Props.makeGust(th.r, th.h, th.dx, th.dz); break;
      case 'spikes': th.w = e.w || 3; th.d = e.d || 3; th.r = Math.max(th.w, th.d) / 2; th.mesh = Props.makeSpikes(th.w, th.d); th.spk = 0; break;
      case 'moth': th.mesh = Props.makeMoth(); th.r = 0.6; th.y = y + (e.h || 1.6); th.hx = e.x; th.hz = e.z; th.hy = th.y; break;
      case 'lantern': th.mesh = Props.makeLantern(); th.r = 1.3; th.lit = false; this.safeSpots.push([e.x, e.z]); break;
      case 'exit': th.mesh = Props.makePortal(0x7ff0ff, 'Level exit'); th.r = 1.8; break;
      case 'portal': th.mesh = Props.makePortal(e.color || 0xffc86b, e.label || 'Portal', e.need ? needText(e.need, this.settings.cozy) : ''); th.r = 1.8; th.target = e.target; th.need = e.need; th.label = e.label; th.cool = 0; this.safeSpots.push([e.x, e.z]); break;
      case 'elder': th.mesh = Props.makeElder(); th.r = 1.7; th.tip = e.tip || 'Thank you, little one!'; th.freed = false; th.idx = this.elderCount++;
        if (e.afterBoss) { th.pendingBoss = true; th.mesh.visible = false; } this.state.eldersTotal++;
        if (this.eldersFound.has(th.idx)) { th.alive = false; th.freed = true; th.t = Math.random() * 6; th.mesh.userData.crystal.visible = false; th.mesh.userData.free.visible = true; this.state.elders++; }
        break;
      // ---- secrets, missions, dragons
      case 'secret': th.r = e.r || 3; th.mesh = Props.makeSparkle(); th.found = this.secretsFound.has(e.id); this.state.secretsTotal++; if (th.found) this.state.secrets++; th.mesh.visible = !th.found && e.clue !== false; break;
      case 'part': th.r = 1.3; th.mesh = Props.makePart(e.look || 'gear'); break;
      case 'ring': th.r = e.r || 1.6; th.y = e.y !== undefined ? e.y : y + 1.5; th.i = e.i || 0; th.mesh = Props.makeCourseRing(th.r); break;
      case 'wooly': th.r = 0.5; th.mesh = Props.makeWooly(); th.hx = e.x; th.hz = e.z; th.heading = Math.random() * TAU; th.t = rnd(0, 2); break;
      case 'giver': th.r = 4; th.mesh = Props.makeGiver(e.color); break;
      case 'sign': th.r = 3.5; th.mesh = Props.makeGiver(e.color || 0x8fd8ff); th.text = e.text; th.cool = 0; break;
      case 'pen': th.r = e.r || 5; th.mesh = Props.makePen(th.r, e.gap || 0); break;
      case 'stall': th.r = 2.4; th.mesh = Props.makeStall(e.color); break;
      case 'zone': th.r = e.r || 2.5; th.mesh = Props.makeSparkle(0x9fffe0); break;
      case 'rival': th.mesh = Props.makeRival(); th.path = e.path.map(([x, z, h]) => [x, this.gy(x, z) + (h === undefined ? 2.5 : h), z]); th.speed = e.speed || 9; th.u = 0; th.x = th.path[0][0]; th.y = th.path[0][1]; th.z = th.path[0][2];
        th.len = 0; for (let i = 1; i < th.path.length; i++) th.len += Math.hypot(th.path[i][0] - th.path[i - 1][0], th.path[i][1] - th.path[i - 1][1], th.path[i][2] - th.path[i - 1][2]); break;
      case 'dragon': {
        const D = DRAGON[e.id]; th.spec = D; th.how = e.how || 'free'; th.r = 1.6; th.mat = th.how === 'cage' ? 'metal' : th.how === 'bramble' ? 'wood' : null;
        th.mesh = new THREE.Group(); th.kid = Props.makeYoungDragon(D); th.mesh.add(th.kid);
        if (th.how === 'cage') { th.cage = Props.makeCage(1.15, 1.8); th.mesh.add(th.cage); }
        if (th.how === 'bramble') { th.bramble = new THREE.Group(); for (const a of [0, Math.PI / 2]) { const b = Props.makeWoodWall(2.7, 1.5, 0.9, 'thicket'); b.rotation.y = a; b.position.set(a ? 0 : 0, 0, 0); th.bramble.add(b); } th.mesh.add(th.bramble); th.kid.scale.multiplyScalar(0.9); }
        th.halo = Props.makeSparkle(0xffe9a8); th.halo.position.y = 1.6; th.mesh.add(th.halo);
        break;
      }
      case 'roost': {
        // the nest in the Mossgate hub: grows with every dragon brought home
        const n = this.owned.size, tier = n >= 30 ? 4 : n >= 20 ? 3 : n >= 10 ? 2 : n >= 3 ? 1 : 0;
        th.mesh = Props.makeNest(tier); th.r = th.mesh.userData.radius + 4; th.kids = []; th.cool = 2;
        let i = 0;
        for (const id of this.owned) { const D = DRAGON[id]; if (!D) continue; const k = Props.makeYoungDragon(D), ring = i < 8 ? 0 : i < 19 ? 1 : 2, cnt = [8, 11, 11][ring], a = ((i - [0, 8, 19][ring]) / cnt) * TAU + ring * 0.4, rr = [1.4, 2.5, 3.5][ring] * (th.mesh.userData.radius / 4.2); k.scale.multiplyScalar(0.8); k.position.set(Math.cos(a) * rr, 0.2, Math.sin(a) * rr); k.rotation.y = -a + Math.PI / 2 + Math.PI; th.mesh.add(k); th.kids.push({ k, D, ph: i * 1.7, a }); i++; }
        break;
      }
      default: return null;
    }
    if (th.id !== undefined && e.t !== 'sunstone') this.byId[th.id] = th;
    if (!th.abs) { if (th.center) th.mesh.position.set(...th.center); else th.mesh.position.set(th.x, th.y, th.z); th.mesh.rotation.y = th.ry; }
    if (e.scale) th.mesh.scale.setScalar(e.scale);
    this.group.add(th.mesh); this.things.push(th);
    // wiring: triggers, targets, things that wait for a group, mission members
    if (e.group) { if (TRIGGERS.has(e.t)) this.groups.addTrigger(e.group, th); else this.groups.addTarget(e.group, th); }
    if (e.fires) this.groups.addTrigger(e.fires, th);
    if (e.wait) { th.dormant = true; th.mesh.visible = false; this.groups.addTarget(e.wait, th); }
    else if (e.wave !== undefined) { th.dormant = true; th.mesh.visible = false; }
    else if (th.boxDef) this._addBox(th);
    const Q = e.m && this.missions[e.m];
    if (Q) { Q.things.push(th); if (e.t === 'giver') Q.giver = th; if (e.t === 'pen') Q.pen = th; if (e.t === 'rival') Q.rival = th; }
    return th;
  }

  _addBox(th) { const b = this.world.addBox(th.boxDef); th.box = b; if (th.kind === 'plat') { b.mesh = th.mesh; if (b.crumble) this.crumbles.push(b); } }
  // something that was waiting appears (a bridge drops, a chest is revealed, an ambush springs)
  wake(th, quiet) {
    if (!th.dormant) return; th.dormant = false;
    if (!th.alive) return;
    th.mesh.visible = true; if (th.boxDef && !th.box) this._addBox(th);
    th.wakeT = 0.5;
    if (!quiet) this.events.push({ type: th.kind === 'plat' ? 'bridge' : 'appear', x: th.x, y: th.y + 0.5, z: th.z });
  }

  toast(text, secs = 3.5) { this.toastText = text; this.toastT = secs; }
  // a one-off explanation, shown the first three times it comes up in a session's save
  tip(key, text) { const n = this.hints[key] || 0; if (n >= 3 || this.tips[key] > this.time) return; this.hints[key] = n + 1; this.tips[key] = this.time + 6; this.toast(text, 3.4); }

  // ---- puzzles: a trigger went off
  fire(id, trig, quiet) {
    const r = this.groups.fire(id, trig);
    if (trig && trig.trail) trig.trail.userData.setLit(this.time);
    if (!r.done) { if (!quiet && trig && r.total > 1) this.toast(`${r.lit} of ${r.total} ${TRIG_WORD[trig.kind] || 'done'}`, 2.2); return r; }
    let focus = null;
    for (const t of r.targets) { this._open(t, quiet); if (!focus && t.x !== undefined && t.kind !== 'tide') focus = t; }
    for (const t of r.group.triggers) if (t.trail) t.trail.userData.setLit(this.time);
    if (!quiet && r.targets.length) { this.events.push({ type: 'gate' }); if (focus) this.reveal(focus); }
    return r;
  }
  _open(t, quiet) {
    switch (t.kind) {
      case 'gate': t.opening = true; if (!quiet) this.toast('A gate rumbles open!', 2.5); break;
      case 'weight': case 'catapult': t.falling = true; break;
      case 'tide': this.liqTarget = t.e.y; if (!quiet) this.toast(t.e.y > this.world.liquid.y ? 'The water is rising!' : 'The level is dropping!', 2.5); break;
      case 'turn': { const gu = this.byId[t.e.gust]; if (gu) { gu.dx = t.e.dx; gu.dz = t.e.dz; this.group.remove(gu.mesh); gu.mesh = Props.makeGust(gu.r, gu.h, gu.dx, gu.dz); gu.mesh.position.set(gu.x, gu.y, gu.z); this.group.add(gu.mesh); if (!quiet) this.toast('The wind swings round!', 2.5); } break; }
      case 'smash': { const o = this.byId[t.e.breaks]; if (o) this._blast(o); break; }
      default: this.wake(t, quiet);
    }
  }
  // briefly show the player what just changed
  reveal(t) { if (t.kind === 'catapult' && this.byId[t.breaks]) t = this.byId[t.breaks]; this.cine = 2.0; this.events.push({ type: 'reveal', x: t.x, y: t.y + (t.hh ? t.hh * 0.5 : 1), z: t.z, secs: 2.0 }); }

  // ---- hurting / dying
  hurt(player, fx, fz, force = 7) {
    if (this.invuln > 0 || this.dying > 0 || this.cine > 0) return;
    const dx = player.x - fx, dz = player.z - fz, d = Math.hypot(dx, dz) || 1;
    this.events.push({ type: 'hurt' });
    if (this.state.hp > 0) {
      this.state.hp--; this.invuln = this.settings.cozy ? 2.2 : 1.6;
      player.knock(dx / d * force, dz / d * force, 6.5, 0.32);
    } else this.die(player);
  }

  // Fell in water / off the world: back to the last safe spot, no hit-points lost.
  splash(player) {
    if (this.dying > 0) return;
    this.dying = 0.9; this.noLife = true; this.events.push({ type: 'fall' });
  }

  // Lava burns one heart, then returns Cinder to the last safe spot. No hearts left: a real death.
  lavaHit(player) {
    if (this.dying > 0) return;
    this.events.push({ type: 'hurt' });
    if (this.state.hp > 0) { this.state.hp--; this.dying = 0.9; this.noLife = true; this.events.push({ type: 'fall' }); }
    else this.die(player);
  }

  die(player) {
    if (this.dying > 0) return;
    this.dying = 1.3; this.state.deaths++; this.events.push({ type: 'death' });
    if (isFinite(this.state.lives)) { this.state.lives--; if (this.state.lives < 0) this.gameOver = true; }
  }

  heal() { if (this.state.hp < this.hpMax) { this.state.hp++; this.events.push({ type: 'heal' }); } }

  _releaseDrops(th, up = 5) {
    for (const g of th.drops) {
      if (g.saved) continue;
      g.state = 2; g.x = th.x; g.y = th.y + 0.6; g.z = th.z; g.delay = 0.4;
      const a = Math.random() * TAU, s = rnd(1.5, 3.2);
      g.vx = Math.cos(a) * s; g.vz = Math.sin(a) * s; g.vy = up + Math.random() * 2;
    }
    th.drops.length = 0;
  }

  _kill(th, how) {
    th.alive = false; if (th.kind !== 'chest' && th.kind !== 'ironchest') th.mesh.visible = false;
    const type = th.kind === 'chest' || th.kind === 'ironchest' ? 'chest' : how === 'burn' ? 'collapse' : how === 'smash' ? 'clang' : 'break';
    this.events.push({ type, x: th.x, y: th.y + 0.5, z: th.z, kind: th.kind });
    this._releaseDrops(th, type === 'chest' ? 8 : 5);
    if (th.e.fires) this.fire(th.e.fires, th);
  }
  // an enemy is beaten: squash, puff, pop of gems
  slay(th, how) {
    if (th.dieT !== undefined) return;
    th.dieT = 0.16;
    this.events.push({ type: 'kill', x: th.x, y: th.y + 0.5, z: th.z, kind: th.ekind || th.kind });
    if (!th.e.minion) this.state.kills++;
    if (th.sunId !== undefined) this._dropSunstone(th);
    if (th.warn) { this.group.remove(th.warn); th.warn = null; }
    this._releaseDrops(th, 5);
    const Q = th.m && this.missions[th.m];
    if (Q) { Q.M.add(); if (Q.M.kind === 'return') Q.carry = true; }
  }

  // ---- wood and metal
  // wrong verb: a wobble and a sound at once, and a hint the first few times
  wrong(th, outcome, player, nx, nz) {
    if (outcome === 'thud' && player.charging && nx !== undefined) player.bumpCharge(nx, nz);
    if ((th.wrongT || 0) > this.time) return;
    th.wrongT = this.time + 0.45; th.wob = 0.35;
    if (outcome === 'glance') th.hot = 0.7;
    if (!(outcome === 'thud' && nx !== undefined)) this.events.push({ type: outcome === 'glance' ? 'tink' : outcome === 'clang' ? 'clang' : outcome === 'thud' ? 'thud' : 'clink', x: th.x, y: th.y + 0.6, z: th.z });
    const h = hintFor(outcome, this.hints); if (h) this.toast(h, 3.4);
  }
  ignite(th, delay = 0) {
    if (th.burn !== undefined || !th.alive || th.dormant) return;
    th.burn = BURN_TIME * (th.burnK || 1); th.burnDelay = delay; th.fxT = 0;
    if (!delay) this.events.push({ type: 'burn', x: th.x, y: th.y + 0.5, z: th.z });
  }
  // darken a prop as it burns (props own their materials, so this never bleeds onto a neighbour)
  _char(th, k) {
    const u = th.mesh.userData; if (u.burn) { u.burn(k); return; } if (th.bramble && th.bramble.children[0].userData.burn) { for (const c of th.bramble.children) c.userData.burn(k); return; }
    if (!th._mats) { th._mats = []; th.mesh.traverse((o) => { if (o.material && o.material.color && !o.isSprite && o.material.isMeshLambertMaterial) th._mats.push({ m: o.material, c: o.material.color.clone() }); }); }
    for (const q of th._mats) { q.m.color.copy(q.c).multiplyScalar(1 - k * 0.82); if (q.m.emissive) q.m.emissive.setRGB((1 - k) * 0.5 * Math.min(1, k * 6), (1 - k) * 0.14 * Math.min(1, k * 6), 0); }
  }
  _tickBurn(th, dt) {
    if (th.burn === undefined) return false;
    if (th.burnDelay > 0) { th.burnDelay -= dt; if (th.burnDelay <= 0) this.events.push({ type: 'burn', x: th.x, y: th.y + 0.5, z: th.z }); return true; }
    const full = BURN_TIME * (th.burnK || 1);
    th.burn -= dt; this._char(th, 1 - Math.max(0, th.burn) / full);
    th.fxT -= dt;
    if (th.fxT <= 0) { th.fxT = 0.045; const s = th.w ? th.w * 0.45 : th.r * 0.7; this.events.push({ type: 'burning', x: th.x + rnd(-s, s) * (th.w >= (th.d || 0) ? 1 : 0.3), y: th.y + rnd(0.1, th.hh || 1.1), z: th.z + rnd(-s, s) * (th.w >= (th.d || 0) ? 0.3 : 1) }); }
    if (th.burn <= 0) { th.burn = undefined; this._burnt(th); }
    return true;
  }
  _burnt(th) {
    // fire catches the wood right beside it
    for (const o of this.things) if (o !== th && o.alive && !o.dormant && o.mat === 'wood' && o.burn === undefined && o.kind !== 'rope' && o.kind !== 'dragon' && Math.hypot(o.x - th.x, o.z - th.z) < (th.r + o.r) * 0.75 + 0.5 && Math.abs(o.y - th.y) < 2) this.ignite(o, 0.2);
    switch (th.kind) {
      case 'barrier': this._clearBarrier(th, 'burn'); break;
      case 'rope': th.alive = false; th.mesh.userData.setBurnt(); this.events.push({ type: 'collapse', x: th.x, y: th.y + 1, z: th.z }); if (th.e.group) this.fire(th.e.group, th); break;
      case 'dragon': if (th.bramble) th.bramble.visible = false; this.events.push({ type: 'collapse', x: th.x, y: th.y + 0.6, z: th.z }); this._freeDragon(th); break;
      case 'keg': this._boom(th); break;
      default: this._kill(th, 'burn');
    }
  }
  _clearBarrier(th, how) {
    if (!th.alive) return;
    if (th.box) this.world.removeBox(th.box);
    th.alive = false; th.mesh.visible = false;
    this.events.push({ type: how === 'burn' ? 'collapse' : how === 'blast' ? 'break' : 'clang', x: th.x, y: th.y + th.hh / 2, z: th.z, kind: 'barrier', big: true });
    if (how !== 'blast') this.toast(how === 'burn' ? 'Burnt away!' : 'Smashed open!', 1.6);
    this._releaseDrops(th, 4);
    if (th.e.fires) this.fire(th.e.fires, th);
  }
  // a powder keg goes off: everything near it gives way, whatever it is made of
  _boom(th, player) {
    if (!th.alive) return;
    th.alive = false; th.mesh.visible = false;
    this.events.push({ type: 'boom', x: th.x, y: th.y + 0.6, z: th.z });
    for (const o of this.things) {
      if (o === th || !o.alive || o.dormant) continue;
      let d = Math.hypot(o.x - th.x, o.z - th.z);
      if (o.box && !o.box.removed) { const b = o.box, cx = Math.min(b.max[0], Math.max(b.min[0], th.x)), cz = Math.min(b.max[2], Math.max(b.min[2], th.z)); d = Math.hypot(th.x - cx, th.z - cz); }
      if (d > th.blastR || Math.abs(o.y - th.y) > 4) continue;
      this._blast(o);
    }
    if (player && this.dying <= 0 && Math.hypot(player.x - th.x, player.z - th.z) < 3.6 && Math.abs(player.y - th.y) < 3) { if (this.settings.cozy) { const dx = player.x - th.x, dz = player.z - th.z, d = Math.hypot(dx, dz) || 1; player.knock(dx / d * 8, dz / d * 8, 7, 0.3); } else this.hurt(player, th.x, th.z, 9); }
    if (th.e.fires) this.fire(th.e.fires, th);
  }
  _blast(o) {
    switch (o.kind) {
      case 'barrier': this._clearBarrier(o, 'blast'); break;
      case 'keg': if (!(o.fuseT > 0)) o.fuseT = 0.3; break;
      case 'crate': case 'barrel': case 'hay': case 'steelcrate': case 'vase': this._kill(o, 'break'); break;
      case 'ironchest': o.openAt = this.time; this._kill(o, 'smash'); break;
      case 'cage': this._openCage(o); break;
      case 'enemy': if (o.dieT === undefined) this.slay(o, 'blast'); break;
      case 'nest': this._smashNest(o); break;
      case 'dragon': if (o.how !== 'free' && !o.freed) { if (o.cage) o.cage.userData.open(this.time); if (o.bramble) o.bramble.visible = false; this._freeDragon(o); } break;
      default: break;
    }
  }
  _openCage(th) { th.alive = false; th.mesh.userData.open(this.time); th.openAt = this.time; this.events.push({ type: 'clang', x: th.x, y: th.y + 1, z: th.z }); this._releaseDrops(th, 7); if (th.e.fires) this.fire(th.e.fires, th); }
  _smashNest(th) { th.alive = false; th.mesh.visible = false; this.events.push({ type: 'clang', x: th.x, y: th.y + 0.6, z: th.z, big: true }); this.state.kills++; this._releaseDrops(th, 6); const Q = th.m && this.missions[th.m]; if (Q) Q.M.add(); }

  _freeDragon(th) {
    if (th.freed) return;
    th.freed = this.time; th.halo.visible = false;
    this.state.dragons++; this.owned.add(th.spec.id); this.newDragons.push(th.spec.id);
    this.events.push({ type: 'dragon', id: th.spec.id, name: th.spec.name, line: th.spec.line, x: th.x, y: th.y + 1, z: th.z });
    this.toast(`${th.spec.name} is free!  "${th.spec.line}"`, 6);
  }

  // is this spot in front of the camera and near enough to be seen? (enemies never start an attack off screen)
  onScreen(x, z) { const v = this.view; if (!v) return true; const dx = x - v.x, dz = z - v.z, d = Math.hypot(dx, dz) || 1; return d < 38 && (dx * v.fx + dz * v.fz) / d > 0.25; }

  // ---- per-step update
  // far things leave the scene graph (their own visible flags are untouched), so the renderer never has to walk them
  _cull() {
    const v = this.view; if (!v) return;
    for (const th of this.things) {
      const R = CULL[th.kind]; if (R === undefined || !th.mesh) continue;
      const dx = th.x - v.x, dz = th.z - v.z, far = dx * dx + dz * dz > R * R;
      if (far !== !!th.culled) { th.culled = far; if (far) this.group.remove(th.mesh); else this.group.add(th.mesh); }
    }
  }

  update(dt, player) {
    if ((this.cullT = (this.cullT || 0) - dt) <= 0) { this.cullT = 0.3; this._cull(); }
    this.time += dt;
    const S = this.state;
    this.invuln = Math.max(0, this.invuln - dt); this.cine = Math.max(0, this.cine - dt);
    if (this.toastT > 0) this.toastT -= dt;
    if (player.dead && this.dying <= 0) { this.splash(player); player.dead = false; }
    if (this.dying > 0) {
      this.dying -= dt;
      if (this.dying <= 0 && this.gameOver) { if (!this._goSent) { this._goSent = true; this.events.push({ type: 'gameover' }); } this.dying = 0.0001; }
      else if (this.dying <= 0) {
        const c = this.noLife ? this.safe : this.checkpoint;
        player.respawn(c.x, c.y, c.z, c.yaw); player.dead = false;
        if (!this.noLife) S.hp = Math.max(S.hp, this.startHp);
        this.noLife = false; this.invuln = 2; this.events.push({ type: 'respawn' });
      }
    }

    // delayed spawns (boss exit portal) and arena limit
    for (let i = this.pending.length - 1; i >= 0; i--) if (this.time >= this.pending[i].at) { const pe = this.pending[i].e; this.pending.splice(i, 1); this._spawn(pe); if (pe.t === 'exit') this.toast('The way out is open!', 3); }
    const ar = this.spec.arena;
    if (ar) {
      const ax = player.x - ar.x, az = player.z - ar.z, ad = Math.hypot(ax, az);
      if (ad > ar.r) { const k = ar.r / ad; player.x = ar.x + ax * k; player.z = ar.z + az * k; }
    }

    // the liquid can move: a slow tide (rising and falling lava) or a level set by a lever
    const liq = this.world.liquid;
    if (liq) {
      const tide = this.spec.liquid && this.spec.liquid.tide;
      if (this.liqTarget !== null) { this.liqBase += Math.sign(this.liqTarget - this.liqBase) * Math.min(Math.abs(this.liqTarget - this.liqBase), dt * 1.1); }
      liq.y = this.liqBase + (tide ? Math.sin(this.time / tide.period * TAU + (tide.phase || 0)) * tide.amp : 0);
    }

    // safe-spot tracking and liquid hazards
    this.safeT -= dt;
    const liqY = liq ? liq.y : -1e9;
    if (player.onGround && this.safeT <= 0 && this.dying <= 0 && !player.groundBox) {
      const sh = (dx, dz) => this.world.sample(player.x + dx, player.z + dz).h;
      // a safe spot must stay dry at the top of the tide, not just right now
      const tdl = this.spec.liquid && this.spec.liquid.tide, top = liq ? Math.max(liqY, this.liqBase + (tdl ? tdl.amp : 0)) : -1e9;
      if (sh(0, 0) > top + 0.15 && sh(1.5, 0) > top - 0.1 && sh(-1.5, 0) > top - 0.1 && sh(0, 1.5) > top - 0.1 && sh(0, -1.5) > top - 0.1) {
        this.safe = { x: player.x, y: player.y, z: player.z, yaw: player.yaw }; this.safeT = 0.5;
      }
    }
    if (liq && this.dying <= 0 && player.y < liqY - 0.15) {
      this.events.push({ type: 'splash', x: player.x, y: liqY, z: player.z, kind: liq.kind });
      if (liq.kind === 'lava') this.lavaHit(player); else this.splash(player);
    }

    const px = player.x, py = player.y, pz = player.z;
    const fxd = Math.sin(player.yaw), fzd = Math.cos(player.yaw);
    const alive = this.dying <= 0;
    const flaming = player.flameT > P.flameTime * 0.1 && alive;
    const charging = (player.chargeT > 0 || !!player.bumpFlag) && alive;
    this.playerSafe = false; for (const s of this.safeSpots) if (Math.abs(px - s[0]) < 5.5 && Math.abs(pz - s[1]) < 5.5) { this.playerSafe = true; break; }

    // crumbling platforms: shake under Cinder's feet, drop, come back
    for (const b of this.crumbles) {
      if (b.hid) { b.crT -= dt; if (b.crT <= 0) { this.world.showBox(b); if (b.mesh) { b.mesh.visible = true; b.mesh.rotation.z = 0; } b.cr = 0; } continue; }
      if (player.groundBox === b) b.cr = (b.cr || 0) + dt; else if (b.cr > 0) b.cr = Math.max(0, b.cr - dt * 0.5);
      if (b.mesh) b.mesh.rotation.z = b.cr > 0.1 ? Math.sin(this.time * 45) * 0.02 * Math.min(1, b.cr * 2) : 0;
      if (b.cr > 0.85) { this.world.hideBox(b); b.crT = 3.6; if (b.mesh) b.mesh.visible = false; this.events.push({ type: 'collapse', x: (b.hid.min[0] + b.hid.max[0]) / 2, y: b.hid.max[1], z: (b.hid.min[2] + b.hid.max[2]) / 2 }); if (player.groundBox === b) { player.groundBox = null; player.onGround = false; } }
    }

    // gems
    const magnet = S.hp > 0 ? 2.6 : 1.1;
    for (const g of this.gems) {
      if (g.state === 0) continue;
      if (g.state === 2) {
        g.vy -= 22 * dt; g.x += g.vx * dt; g.z += g.vz * dt; g.y += g.vy * dt;
        g.delay -= dt;
        const gy = this.gy(g.x, g.z, g.y + 0.6) + 0.55;
        if (g.vy < 0 && g.y <= gy) { g.y = gy; if (g.vy < -4) { g.vy = -g.vy * 0.4; g.vx *= 0.6; g.vz *= 0.6; } else { g.state = 1; } }
      }
      if (!alive || g.delay > 0) continue;
      const dx = px - g.x, dy = (py + 0.5) - g.y, dz = pz - g.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < 0.9 * 0.9) { this._collect(g); continue; }
      if (d2 < magnet * magnet && g.state === 1) {
        const d = Math.sqrt(d2); const sp = 14 * dt;
        g.x += dx / d * sp; g.y += dy / d * sp; g.z += dz / d * sp;
      }
    }

    // things
    for (const th of this.things) {
      if (th.dormant) continue;
      if (th.dieT !== undefined) { if (th.alive) { th.dieT -= dt; const k = 1 - Math.max(0, th.dieT) / 0.16; th.mesh.scale.set(1 + k * 0.6, Math.max(0.06, 1 - k), 1 + k * 0.6); if (th.dieT <= 0) { th.alive = false; th.mesh.visible = false; } } continue; }
      if (!th.alive) { this._after(th, dt, player); continue; }
      if (th.pendingBoss) { if (this.bossDefeated) { th.pendingBoss = false; th.mesh.visible = true; this.events.push({ type: 'rescue', x: th.x, y: th.y + 1, z: th.z }); } else continue; }
      if (th.wakeT > 0) { th.wakeT -= dt; const k = 1 - Math.max(0, th.wakeT) / 0.5; th.mesh.scale.setScalar(0.4 + 0.6 * (1 - Math.pow(1 - k, 3))); }
      if (th.wob > 0) { th.wob -= dt; th.mesh.rotation.z = Math.sin(th.wob * 42) * 0.09 * Math.max(0, th.wob / 0.35); if (th.wob <= 0) th.mesh.rotation.z = 0; }
      if (th.hot > 0) { th.hot -= dt; const gm = th.mesh.userData.glowMat || (th.cage && th.cage.userData.glowMat); if (gm) gm.emissive.setRGB(Math.max(0, th.hot) * 1.1, Math.max(0, th.hot) * 0.42, 0.03); }
      const dx = th.x - px, dz = th.z - pz, dy = th.y - py;
      const dist = Math.hypot(dx, dz);
      const fwd = dx * fxd + dz * fzd, lat = dx * fzd - dz * fxd;
      let inCone = flaming && fwd > -0.2 && fwd < 3.3 && Math.abs(lat) < fwd * 0.65 + 0.8 && Math.abs(dy) < 1.8 && !(th.flameId === player.flameId);
      let inCharge = charging && fwd > -0.5 && fwd < 1.5 + th.r && Math.abs(lat) < 0.8 + th.r && Math.abs(dy) < 1.4;
      // neither fire nor horns pass through a solid wall: what is shut in a room stays out of reach until the door is open
      if ((inCone || inCharge) && !th.box && dist > 1.2 && this.world.raycast(px, py + 0.7, pz, th.x, th.y + 0.7, th.z, 0) < 0.96) inCone = inCharge = false;
      if (th.tick) { th.tick(dt, player, inCone, inCharge, alive); continue; }
      if (this._tickBurn(th, dt)) { if (th.kind === 'dragon') th.kid.userData.tick(this.time + th.x, 0.6); continue; }
      const verb = inCharge ? 'charge' : inCone ? 'flame' : null;
      if (inCone) th.flameId = player.flameId;
      switch (th.kind) {
        case 'crate': case 'barrel': case 'hay': case 'steelcrate': case 'vase': case 'ironchest': case 'cage': case 'nest':
          if (verb) {
            const out = strike(th.mat, verb);
            if (out === 'burn') this.ignite(th);
            else if (out === 'smash') { if (th.kind === 'ironchest') { th.openAt = this.time; this._kill(th, 'smash'); } else if (th.kind === 'cage') this._openCage(th); else if (th.kind === 'nest') this._smashNest(th); else this._kill(th, 'smash'); }
            else if (out === 'break') this._kill(th, 'break');
            else this.wrong(th, out, player, -fxd, -fzd);
          }
          if (th.kind === 'nest' && th.alive) this._updateNest(th, dt, dist, alive);
          break;
        case 'chest':
          // opens when Cinder runs into it (or charges / flames it)
          if (verb || (alive && dist < th.r + 0.5 && Math.abs(dy) < 1.4)) { th.openAt = this.time; this._kill(th, 'touch'); }
          break;
        case 'keg':
          th.mesh.userData.flash(th.fuseT > 0 ? 1 : 0, this.time);
          if (th.fuseT > 0) { th.fuseT -= dt; if (th.fuseT <= 0) this._boom(th, player); }
          else if (verb === 'flame') { th.fuseT = 0.9; this.events.push({ type: 'fuse', x: th.x, y: th.y + 1, z: th.z }); this.tip('keg', 'It is lit! Stand back!'); }
          else if (verb === 'charge') this.wrong(th, 'thud', player, -fxd, -fzd);
          break;
        case 'fuse':
          th.mesh.userData.setBurn(th.u, this.time);
          if (th.u < 0) { if (verb === 'flame') { th.u = 0; this.events.push({ type: 'fuse', x: th.x, y: th.y + 0.3, z: th.z }); } }
          else if (th.u < 1) {
            th.u = Math.min(1, th.u + dt * 5 / th.len);
            th.fxT = (th.fxT || 0) - dt; if (th.fxT <= 0) { th.fxT = 0.25; this.events.push({ type: 'fuse', quiet: true }); }
            if (th.u >= 1) { const o = this.byId[th.to]; if (o && o.alive) { if (o.kind === 'keg') o.fuseT = 0.35; else if (o.kind === 'brazier') this._lightBrazier(o); else if (o.mat === 'wood') this.ignite(o); } }
          }
          break;
        case 'moth': this._updateMoth(th, dt, inCone, player); break;
        case 'lantern':
          if (alive && dist < th.r && Math.abs(dy) < 2 && !th.lit) this._light(th);
          if (inCone && !th.lit) this._light(th);
          th.mesh.userData.tick(this.time, th.lit, th.x);
          break;
        case 'elder': if (alive && dist < th.r && Math.abs(dy) < 2.2) this._rescue(th); break;
        case 'exit': th.mesh.userData.spin(this.time); if (alive && !this.finished && dist < th.r && Math.abs(dy) < 2.5) { this.finished = true; this.events.push({ type: 'exit' }); } break;
        case 'portal': this._updatePortal(th, dt, player, dist, dy, alive); break;
        case 'enemy': updateEnemy(this, th, dt, player, inCone, inCharge, alive); break;
        case 'sunstone': this._updateSunstone(th, dt, player, dist, dy, alive); break;
        case 'vent': {
          const on = !th.pulse || (this.time % (th.pulse[0] + th.pulse[1])) < th.pulse[0];
          th.mesh.userData.spin(this.time); th.mesh.visible = on || (this.time * 6) % 1 < 0.5;
          if (on && alive && dist < th.r && py > th.y - 0.5 && py < th.y + th.h) player.updraft = th.power * Math.min(1, (th.y + th.h - py) / 2.5);
          break;
        }
        case 'spring': {
          th.sq = Math.max(0, (th.sq || 0) - dt * 4);
          th.mesh.userData.setSquash(th.sq, this.time);
          if (alive && dist < th.r && py <= th.y + th.top && py >= th.y - 0.6 && player.vy <= 2) { player.bounce(th.power); th.sq = 1; this.events.push({ type: 'spring' }); }
          break;
        }
        case 'barrier': {
          const b = th.box, cx = Math.min(b.max[0], Math.max(b.min[0], px)), cz = Math.min(b.max[2], Math.max(b.min[2], pz));
          const bd = Math.hypot(px - cx, pz - cz), ahead = (th.x - px) * fxd + (th.z - pz) * fzd, near = th.flat ? Math.abs(py - th.y) < 1.3 : py > th.y - 1 && py < th.y + th.hh + 0.5;
          const hitC = charging && bd < 1.15 && (ahead > 0 || bd < 0.3) && near;
          const hitF = flaming && bd < 3.0 && (ahead > -0.5 || bd < 0.5) && near && th.fid !== player.flameId;
          if (hitC || hitF) {
            if (hitF) th.fid = player.flameId;
            const out = strike(th.mat, hitC ? 'charge' : 'flame');
            if (out === 'burn') this.ignite(th);
            else if (out === 'smash') this._clearBarrier(th, 'smash');
            else this.wrong(th, out, player);
          }
          break;
        }
        case 'brazier': {
          th.mesh.userData.tick(this.time, th.lit);
          if (!th.lit && inCone) this._lightBrazier(th);
          else if (!th.lit && verb === 'charge') this.tip('brazier', 'Breathe fire on it to light it.');
          break;
        }
        case 'lever': {
          th.mesh.userData.tick(this.time);
          if (th.on && th.k < 1) { th.k = Math.min(1, th.k + dt / 0.25); th.mesh.userData.setOn(th.k); }
          if (!th.on && verb === 'charge') { this.events.push({ type: 'lever', x: th.x, y: th.y + 1, z: th.z }); if (th.e.fires) this.fire(th.e.fires, th, true); if (th.e.group) this.fire(th.e.group, th); else th.on = true; const Q = th.m && this.missions[th.m]; if (Q) Q.M.add(); }
          else if (!th.on && verb === 'flame') this.wrong(th, 'glance', player);
          break;
        }
        case 'bell': {
          th.mesh.userData.tick(this.time);
          if (verb === 'charge' && (th.rungT || 0) < this.time) {
            th.rungT = this.time + 0.7; th.mesh.userData.ring(this.time); this.events.push({ type: 'bell', x: th.x, y: th.y + 2, z: th.z, f: 300 + ((th.x * 13) % 5) * 30 });
            if (!th.on) { const Q = th.m && this.missions[th.m]; if (th.e.group) this.fire(th.e.group, th); else th.on = true; if (Q) Q.M.add(); th.mesh.userData.setDone(); }
          } else if (verb === 'flame') this.wrong(th, 'glance', player);
          break;
        }
        case 'rope': th.mesh.userData.tick(this.time, false); if (verb === 'flame') this.ignite(th); else if (verb === 'charge') this.wrong(th, 'thud', player, -fxd, -fzd); break;
        case 'gate': {
          if (th.opening) {
            th.open = Math.min(1, th.open + dt / 1.3); th.mesh.userData.setOpen(th.open);
            if (th.open >= 1) { this.world.removeBox(th.box); th.alive = false; }
          } else if (verb) { const b = th.box, cx = Math.min(b.max[0], Math.max(b.min[0], px)), cz = Math.min(b.max[2], Math.max(b.min[2], pz)); if (Math.hypot(px - cx, pz - cz) < 2.5) this.wrong(th, 'chained', player); }
          break;
        }
        case 'weight': if (th.falling && th.k < 1) { th.k = Math.min(1, th.k + dt / 0.45); th.mesh.userData.drop(th.k); if (th.k >= 1) { this.events.push({ type: 'slam', x: th.x, y: th.y, z: th.z }); const o = this.byId[th.breaks]; if (o) this._blast(o); } } break;
        case 'catapult': {
          const tie = this.byId[th.e.rope], ud = th.mesh.userData;
          if (!th.falling) { if (th.k > 0 && (!tie || !tie.dormant)) { th.k = Math.max(0, th.k - dt / 0.9); ud.swing(th.k); ud.load.visible = th.k < 0.4; } }
          else if (th.fly < 0) { th.k = Math.min(1, th.k + dt / 0.22); ud.swing(th.k); if (th.k >= 1) { th.fly = 0; ud.load.visible = false; th.shot.visible = true; this.events.push({ type: 'thud', x: th.x, y: th.y + 2, z: th.z }); } }
          else if (th.fly < 1) {
            const o = this.byId[th.breaks], tx = o ? o.x : th.x + 12, tz = o ? o.z : th.z, ty = o ? o.y + 1.5 : th.y;
            th.fly = Math.min(1, th.fly + dt / 1.2); const f = th.fly;
            th.shot.position.set(th.x + (tx - th.x) * f, th.y + 5 + (ty - th.y - 5) * f + Math.sin(f * Math.PI) * 8, th.z + (tz - th.z) * f); th.shot.rotation.x += dt * 9;
            if (f >= 1) { th.shot.visible = false; this.events.push({ type: 'boom', x: tx, y: ty, z: tz }); if (o) this._blast(o); }
          }
          break;
        }
        case 'beam': th.beamMat.opacity = 0.6 + Math.sin(this.time * 6) * 0.15; break;
        case 'glow': th.glow.material.opacity = (th.e.opacity || 0.55) * (0.85 + Math.sin(this.time * 1.7) * 0.15); break;
        case 'wheel': th.mesh.userData.turn((this.world.time / th.period + th.phase) * TAU); break;
        case 'party': th.cool -= dt; if (th.cool <= 0 && dist < th.r) { th.cool = rnd(0.5, 1.3); const a = Math.random() * TAU, rr = rnd(4, 16); this.events.push({ type: 'firework', x: th.x + Math.cos(a) * rr, y: th.y + rnd(6, 13), z: th.z + Math.sin(a) * rr }); if (!th.said) { th.said = true; this.toast(e_party(this.owned.size), 8); this.events.push({ type: 'milestone' }); } } break;
        case 'plat': if (th.arrows) th.arrows.userData.tick(this.time); if (th.mesh.userData.tick) th.mesh.userData.tick(this.time); break;
        case 'gust': {
          th.mesh.userData.spin(this.time);
          if (alive && !player.onGround && dist < th.r && py > th.y - 1 && py < th.y + th.h) { player.vx += th.dx * th.force * dt; player.vz += th.dz * th.force * dt; player.carryT = Math.max(player.carryT, 0.25); }
          break;
        }
        case 'spikes': {
          if (alive && py < th.y + 0.8 && py > th.y - 1 && Math.abs(px - th.x) < th.w / 2 + 0.2 && Math.abs(pz - th.z) < th.d / 2 + 0.2) this.hurt(player, th.x, th.z, 5);
          break;
        }
        // ---- secrets, missions, dragons
        case 'secret':
          if (th.mesh.visible) th.mesh.userData.tick(this.time);
          if (!th.found && alive && dist < th.r && Math.abs(dy) < 3.5) { th.found = true; th.mesh.visible = false; this.secretsFound.add(th.id); S.secrets++; this.events.push({ type: 'secret', x: px, y: py + 1, z: pz }); this.toast(`Secret found!  ${S.secrets} of ${S.secretsTotal}`, 3); }
          break;
        case 'part': th.mesh.userData.tick(this.time); if (alive && dist < th.r && Math.abs(dy) < 2.2) { th.alive = false; th.mesh.visible = false; this.events.push({ type: 'ring', x: th.x, y: th.y + 1, z: th.z }); const Q = this.missions[th.m]; if (Q) Q.M.add(); } break;
        case 'zone': th.mesh.userData.tick(this.time); if (alive && dist < th.r && Math.abs(dy) < 3) { th.alive = false; th.mesh.visible = false; const Q = this.missions[th.m]; if (Q) Q.M.add(); } break;
        case 'ring': this._updateRing(th, player, dist, alive); break;
        case 'wooly': this._updateWooly(th, dt, player, dist, alive); break;
        case 'pen': th.mesh.userData.tick(this.time); break;
        case 'giver': {
          const Q = this.missions[th.m], M = Q && Q.M;
          th.mesh.userData.tick(this.time, !M || M.done ? 2 : M.active ? 1 : 0);
          th.mesh.rotation.y += angDiff(Math.atan2(-dx, -dz), th.mesh.rotation.y) * Math.min(1, dt * 4);
          if (M && alive && dist < th.r && Math.abs(dy) < 3 && !th.greeted) {
            th.greeted = true;
            if (M.done) this.toast(Q.def.thanks || 'Thank you, little dragon!', 3);
            else if (M.active) this.toast(`${M.title}: ${M.goal}`, 3.5);
            else if (Q.def.needStart && M.kind !== 'race') M.start();
            else { this.focusM = Q; this.events.push({ type: 'mission' }); this.toast(`${M.title}: ${M.goal}`, 4.5); }
          }
          if (dist > th.r + 6) th.greeted = false;
          break;
        }
        case 'sign': th.mesh.userData.tick(this.time, 1); th.cool -= dt; if (alive && dist < th.r && th.cool <= 0) { th.cool = 25; this.toast(th.text, 5); } break;
        case 'stall': { const Q = this.missions[th.m]; th.mesh.userData.tick(this.time, !!th.done || (Q && Q.M.wasDone)); if (Q && Q.carry && !th.done && alive && dist < th.r) { th.done = true; this.events.push({ type: 'ring', x: th.x, y: th.y + 1, z: th.z }); Q.M.add(); } break; }
        case 'rival': th.mesh.userData.tick(this.time, th.moving); break;
        case 'dragon': {
          if (th.freed) break;
          th.kid.userData.tick(this.time + th.x, dist < 7 ? 0.5 : 0); th.halo.userData.tick(this.time); if (th.cage) th.cage.userData.tick(this.time);
          th.kid.rotation.y += angDiff(Math.atan2(-dx, -dz) - th.ry, th.kid.rotation.y) * Math.min(1, dt * 3);
          if (th.how === 'free') { if (alive && dist < th.r && Math.abs(dy) < 2.4) this._freeDragon(th); }
          else if (verb) {
            const out = strike(th.mat, verb);
            if (out === 'burn') this.ignite(th);
            else if (out === 'smash') { th.cage.userData.open(this.time); this.events.push({ type: 'clang', x: th.x, y: th.y + 1, z: th.z, big: true }); this._freeDragon(th); }
            else this.wrong(th, out, player, -fxd, -fzd);
          }
          break;
        }
        case 'roost': {
          th.mesh.userData.tick(this.time); const near = dist < th.r;
          for (const q of th.kids) q.k.userData.tick(this.time + q.ph, near ? 0.7 : 0.08);
          th.cool -= dt;
          if (near && alive && th.cool <= 0) { th.cool = 9; if (th.kids.length) { const q = th.kids[Math.floor(Math.random() * th.kids.length)]; this.toast(`${q.D.name}:  "${q.D.line}"`, 4); } else this.toast('An empty nest. Somewhere out there, lost little dragons need a way home.', 5); }
          break;
        }
      }
      if (th.kind === 'elder') this._updateElder(th, dt);
    }

    // bolts and lobbed things
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt; if (b.g) b.vy -= b.g * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      b.mesh.position.set(b.x, b.y, b.z);
      if (b.warn) { b.wt -= dt; b.warn.userData.set(1 - Math.max(0, b.wt) / b.w0, this.time); }
      const landed = b.y < this.gy(b.x, b.z, b.y + 0.5);
      let gone = b.life <= 0 || landed;
      if (!gone && alive && Math.hypot(b.x - px, b.z - pz) < 0.6 && Math.abs(b.y - (py + 0.5)) < 0.8) { this.hurt(player, b.x - b.vx, b.z - b.vz, 6); gone = true; }
      else if (landed && b.blast && alive && Math.hypot(b.x - px, b.z - pz) < b.blast && Math.abs(b.y - py) < 1.6) this.hurt(player, b.x, b.z, 6);
      if (!gone && flaming) { const dx = b.x - px, dz = b.z - pz; const f = dx * fxd + dz * fzd; if (f > 0 && f < 2.6 && Math.abs(dx * fzd - dz * fxd) < 1.4 && Math.abs(b.y - py - 0.5) < 1.6) gone = true; }
      if (gone) { this.events.push({ type: b.blast ? 'thud' : 'zap', x: b.x, y: b.y, z: b.z }); this.group.remove(b.mesh); if (b.warn) this.group.remove(b.warn); this.bolts.splice(i, 1); }
    }

    this._updateMissions(dt, player);
    this._updateWick(dt, player);
  }

  // things that still animate after they are "done": opened chests, freed dragons, rescued elders, burst cages
  _after(th, dt, player) {
    if (th.kind === 'elder') this._updateElder(th, dt);
    else if (th.kind === 'cage') th.mesh.userData.tick(this.time);
  }

  _collect(g) {
    g.state = 0; this.state.gems += g.v; this.collected.add(g.slot);
    this.events.push({ type: 'gem', v: g.v, x: g.x, y: g.y, z: g.z });
  }

  // ---- missions
  _updateRing(th, player, dist, alive) {
    const Q = this.missions[th.m], M = Q && Q.M;
    if (!M) return;
    const race = M.kind === 'race';
    const state = M.done ? 2 : race ? (th.e.start ? (M.active ? 0 : 1) : (M.active ? 1 : 0)) : th.done ? 2 : (th.i === Q.next ? 1 : 0);
    th.mesh.userData.tick(this.time, state); th.mesh.rotation.y = th.ry;
    if (M.done || !alive || dist > th.r || Math.abs(player.y + 0.5 - th.y) > th.r + 0.4) return;
    if (race) { if (th.e.start && !M.active) { if (M.start()) { Q.rival.u = 0; } } else if (th.e.goal && M.active) M.add(); return; }
    if (th.done || th.i !== Q.next) return;
    th.done = true; Q.next++; this.events.push({ type: 'ring', x: th.x, y: th.y, z: th.z }); M.add();
  }
  _updateWooly(th, dt, player, dist, alive) {
    const Q = this.missions[th.m], pen = Q && Q.pen, u = th.mesh.userData;
    th.t -= dt; th.bleatT = (th.bleatT || 0) - dt;
    if (pen && !th.penned && Math.hypot(th.x - pen.x, th.z - pen.z) < pen.r - 0.7) { th.penned = true; this.events.push({ type: 'bleat', x: th.x }); this.events.push({ type: 'heal' }); }
    let sp = 0;
    if (th.penned) {
      if (th.t <= 0) { th.t = rnd(1, 3); th.heading = Math.random() * TAU; th.walk = Math.random() < 0.5; }
      if (Math.hypot(th.x - pen.x, th.z - pen.z) > pen.r - 1.5) th.heading = Math.atan2(pen.x - th.x, pen.z - th.z);
      sp = th.walk ? 0.8 : 0;
    } else if (alive && dist < 6.5) {
      // runs from Cinder, drifting toward the pen: herding is steering, not chasing
      let hx = th.x - player.x, hz = th.z - player.z; const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
      if (pen) { const tx = pen.x - th.x, tz = pen.z - th.z, tl = Math.hypot(tx, tz) || 1, k = tl < 10 ? 0.75 : 0.4; hx = hx * (1 - k) + tx / tl * k; hz = hz * (1 - k) + tz / tl * k; }
      th.heading += angDiff(Math.atan2(hx, hz), th.heading) * Math.min(1, dt * 6); sp = 3.7;
      if (th.bleatT <= 0) { th.bleatT = rnd(2, 3.5); this.events.push({ type: 'bleat', x: th.x }); }
    } else {
      if (th.t <= 0) { th.t = rnd(1.5, 4); th.heading = Math.random() * TAU; th.walk = Math.random() < 0.4; }
      if (Math.hypot(th.x - th.hx, th.z - th.hz) > 5 && !pen) th.heading = Math.atan2(th.hx - th.x, th.hz - th.z);
      sp = th.walk ? 0.7 : 0;
    }
    if (sp > 0 && moveOn(this, th, th.x + Math.sin(th.heading) * sp * dt, th.z + Math.cos(th.heading) * sp * dt) === false) th.heading += rnd(1.5, 2.5);
    th.y += (this.gy(th.x, th.z, th.y + 0.5) - th.y) * Math.min(1, dt * 20);
    th.mesh.position.set(th.x, th.y, th.z); th.mesh.rotation.y = th.heading;
    const sw = sp > 0.1 ? Math.sin(this.time * (sp > 2 ? 22 : 9)) * 0.06 : 0;
    u.legs.forEach((l, i) => { l.position.y = 0.13 + (i % 2 ? sw : -sw); });
    u.body.position.y = sp > 2 ? Math.abs(Math.sin(this.time * 14)) * 0.08 : 0;
  }
  _updateNest(th, dt, dist, alive) {
    th.cool -= dt; th.puff = Math.max(0, th.puff - dt * 2);
    th.mesh.userData.tick(this.time, th.puff);
    th.brood = th.brood.filter((b) => b.alive && b.dieT === undefined);
    const max = this.settings.cozy ? 2 : 3;
    if (th.cool <= 0 && alive && dist < 26 && dist > 3 && th.brood.length < max && this.onScreen(th.x, th.z)) {
      th.cool = this.settings.cozy ? 9 : 6; th.puff = 1;
      const a = Math.random() * TAU, b = this._spawn({ t: 'enemy', kind: th.e.spawn || 'stroller', x: th.x + Math.cos(a) * 1.6, z: th.z + Math.sin(a) * 1.6, patrol: 7, drop: [], minion: true });
      if (b) { b.wakeT = 0.5; th.brood.push(b); this.events.push({ type: 'appear', x: b.x, y: b.y + 0.4, z: b.z }); this.tip('nest', 'That pot keeps hatching pests. It is metal: charge it!'); }
    }
  }
  _updateMissions(dt, player) {
    for (const Q of this.mList) {
      const M = Q.M;
      if (M.kind === 'herd' && Q.pen && !M.done) { const n = Q.things.filter((t) => t.kind === 'wooly' && t.penned).length; if (n > M.count) { if (!M.active) M.start(); M.set(n); } }
      if (M.kind === 'race' && Q.rival) {
        const r = Q.rival; r.moving = M.active;
        if (M.active) { r.u = Math.min(1, r.u + r.speed * (this.settings.cozy ? 0.82 : 1) * dt / r.len); if (r.u >= 1) M.miss('rival'); }
        let d = r.u * r.len, i = 1; while (i < r.path.length - 1) { const a = r.path[i - 1], b = r.path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (d <= l) break; d -= l; i++; }
        const a = r.path[i - 1], b = r.path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, f = Math.min(1, d / l);
        r.x = a[0] + (b[0] - a[0]) * f; r.y = a[1] + (b[1] - a[1]) * f + Math.sin(this.time * 3) * 0.2; r.z = a[2] + (b[2] - a[2]) * f;
        r.mesh.position.set(r.x, r.y, r.z); r.mesh.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]);
      }
      if (M.kind === 'arena' && M.active) {
        const wave = Q.things.filter((t) => t.e.wave === Q.wave);
        if (wave.length && wave.every((t) => !t.alive || t.dieT !== undefined)) { Q.wave++; const next = Q.things.filter((t) => t.e.wave === Q.wave); for (const t of next) this.wake(t); if (next.length) this.toast('Here come more!', 2); }
      }
      M.tick(dt);
      for (const ev of M.drain()) this._missionEvent(Q, ev);
    }
    const Q = this.focusM;
    this.state.mission = Q && (Q.M.active || (Q.M.done && this.time < (Q.doneAt || 0) + 4)) ? { title: Q.M.title, label: Q.M.label(), time: Q.M.timed && Q.M.active ? Q.M.time : null, done: Q.M.done } : null;
  }
  _missionEvent(Q, ev) {
    const M = Q.M;
    switch (ev.type) {
      case 'start':
        this.focusM = Q; this.events.push({ type: 'mission' }); this.toast(`${M.title}: ${M.goal}`, 4);
        if (M.kind === 'arena') { Q.wave = 0; for (const t of Q.things) if (t.e.wave === 0) this.wake(t); }
        break;
      case 'progress': this.focusM = Q; break;
      case 'miss':
        this.toast(MISS_TEXT[ev.why] || MISS_TEXT.time, 3.5); this.events.push({ type: 'locked' });
        Q.next = 0; for (const t of Q.things) if (t.kind === 'ring') t.done = false;
        if (Q.rival) Q.rival.u = 0; if (Q.giver) Q.giver.greeted = false;
        break;
      case 'done':
        this.missionsDone.add(M.id); Q.doneAt = this.time; this.focusM = Q;
        this.events.push({ type: 'missionDone' }); this.toast(`${M.title}: done!  ${Q.def.reward || ''}`, 4.5);
        this.fire('mission:' + M.id, null, false);
        break;
    }
  }

  // is this portal still locked (not enough Elders / gems, or the guardian is alive)?
  _portalLocked(th) {
    const need = th.need || {}, T = this.totals;
    const needE = need.elders ? Math.ceil(need.elders * (this.settings.cozy ? 0.75 : 1)) : 0;
    return needE > T.elders || (need.gems || 0) > T.gems || !!(need.done && !(T.done || []).includes(need.done)) || (need.dragons || 0) > this.owned.size;
  }

  _updatePortal(th, dt, player, dist, dy, alive) {
    if (th.need && th.mesh.userData.setLocked) { const lk = this._portalLocked(th); if (lk !== th.locked) { th.locked = lk; th.mesh.userData.setLocked(lk); } }
    th.mesh.userData.spin(this.time);
    th.cool = Math.max(0, th.cool - dt);
    if (!alive || dist > th.r || Math.abs(dy) > 2.5 || th.cool > 0) return;
    th.cool = 1.5;
    const need = th.need || {}, T = this.totals;
    const needE = need.elders ? Math.ceil(need.elders * (this.settings.cozy ? 0.75 : 1)) : 0;
    if (needE > T.elders) { const m = needE - T.elders; this.toast(`Rescue ${m} more Elder${m > 1 ? 's' : ''} to open this`, 3); this.events.push({ type: 'locked' }); return; }
    if (need.done && !(T.done || []).includes(need.done)) { this.toast('Defeat the guardian of this world first', 3); this.events.push({ type: 'locked' }); return; }
    if ((need.gems || 0) > T.gems) { this.toast(`Collect ${need.gems - T.gems} more gems to open this`, 3); this.events.push({ type: 'locked' }); return; }
    if ((need.dragons || 0) > this.owned.size) { const m = need.dragons - this.owned.size; this.toast(`Bring ${m} more lost dragon${m > 1 ? 's' : ''} home to open this`, 3.5); this.events.push({ type: 'locked' }); return; }
    this.events.push({ type: 'portal', target: th.target });
  }

  _dropSunstone(th) {
    const st = { kind: 'sunstone', id: th.sunId, x: th.x, y: th.y + 0.9, z: th.z, alive: true, r: 1.4, drops: [], bob: 0, vy: 7, mesh: Props.makeSunstone(), e: {} };
    st.mesh.position.set(st.x, st.y, st.z); this.group.add(st.mesh); this.things.push(st);
    this.toast('The thief dropped a Sunstone!', 2.5);
  }

  _updateSunstone(th, dt, player, dist, dy, alive) {
    if (th.vy !== undefined) {
      th.vy -= 22 * dt; th.y += th.vy * dt;
      const gy = this.gy(th.x, th.z, th.y + 0.5) + 1.0;
      if (th.vy < 0 && th.y <= gy) { th.y = gy; th.vy = undefined; th.base = gy; }
    } else { th.base = th.base === undefined ? th.y : th.base; th.y = th.base + Math.sin(this.time * 2.2 + th.bob) * 0.18; }
    th.mesh.position.set(th.x, th.y, th.z); th.mesh.userData.spin(this.time);
    if (alive && dist < th.r && Math.abs(dy) < 2.2) {
      th.alive = false; th.mesh.visible = false;
      this.state.sunstones++; this.sunFound.add(th.id);
      this.events.push({ type: 'sunstone', x: th.x, y: th.y, z: th.z });
      this.toast('Sunstone recovered!', 3);
    }
  }

  _lightBrazier(th) {
    if (th.lit) return;
    th.lit = true; th.mesh.userData.setLit(true); this.lampsLit = (this.lampsLit || 0) + 1;
    this.events.push({ type: 'brazier', x: th.x, y: th.y + 1.5, z: th.z });
    if (th.e.fires) this.fire(th.e.fires, th, true);
    const Q = th.m && this.missions[th.m]; if (Q) Q.M.add();
    if (th.e.group) this.fire(th.e.group, th);
  }

  _light(th) { th.lit = true; th.mesh.userData.setLit && th.mesh.userData.setLit(true); this.checkpoint = { x: th.x + Math.sin(th.ry) * 1.5, y: th.y, z: th.z + Math.cos(th.ry) * 1.5, yaw: th.ry }; this.events.push({ type: 'checkpoint' }); this.toast('Checkpoint lit!', 1.8); }

  _rescue(th) {
    th.alive = false; th.freed = true; th.t = 0;
    this.state.elders++; this.eldersFound.add(th.idx);
    th.mesh.userData.crystal.visible = false; th.mesh.userData.free.visible = true;
    this.events.push({ type: 'rescue', x: th.x, y: th.y + 1, z: th.z });
    this.toast(th.tip, 6);
  }
  _updateElder(th, dt) {
    if (!th.freed) { th.mesh.userData.crystal.rotation.y += dt * 0.3; return; }
    th.t += dt; const f = th.mesh.userData.free; f.position.y = Math.abs(Math.sin(th.t * 4)) * 0.35; f.rotation.y += dt * 1.5;
  }

  _updateMoth(th, dt, inCone, player) {
    th.t = (th.t || 0) + dt;
    th.x = th.hx + Math.sin(th.t * 0.9) * 2.2; th.z = th.hz + Math.cos(th.t * 0.7) * 2.2; th.y = th.hy + Math.sin(th.t * 2.3) * 0.35;
    const u = th.mesh.userData, f = Math.sin(this.time * 22) * 0.9;
    u.wl.rotation.z = f; u.wr.rotation.z = -f; u.tick && u.tick(this.time, th.hx);
    th.mesh.position.set(th.x, th.y, th.z); th.mesh.rotation.y = th.t * 0.9;
    if (inCone) {
      th.alive = false; th.mesh.visible = false; this.heal();
      this.events.push({ type: 'moth', x: th.x, y: th.y, z: th.z });
    }
  }

  // Wick orbits Cinder. In Cozy mode, on a level already finished once, it leans toward the nearest secret still unfound.
  _updateWick(dt, player) {
    const hp = this.state.hp, w = this.wick;
    w.visible = hp > 0 && this.dying <= 0;
    if (!w.visible) return;
    this.wickA += dt * 2.6;
    this.wickScan = (this.wickScan || 0) - dt;
    if (this.wickScan <= 0) {
      this.wickScan = 0.6; this.wickGo = null;
      if (this.settings.cozy && this.prog.done) { let bd = 1e9; for (const th of this.things) if (th.kind === 'secret' && !th.found) { const d = Math.hypot(th.x - player.x, th.z - player.z); if (d < bd) { bd = d; this.wickGo = th; } } }
    }
    const a = this.wickA, go = this.wickGo;
    let cx = player.x, cz = player.z, rad = 0.85, lift = 1.35;
    if (go) { const dx = go.x - player.x, dz = go.z - player.z, d = Math.hypot(dx, dz) || 1, k = Math.min(2.6, d * 0.5); cx += dx / d * k; cz += dz / d * k; rad = 0.3; lift = 1.5; }
    const tx = cx + Math.cos(a) * rad, ty = player.y + lift + Math.sin(a * 1.7) * 0.18, tz = cz + Math.sin(a) * rad;
    w.position.x += (tx - w.position.x) * Math.min(1, dt * 9); w.position.y += (ty - w.position.y) * Math.min(1, dt * 9); w.position.z += (tz - w.position.z) * Math.min(1, dt * 9);
    const u = w.userData, col = WICK_COLORS[hp];
    u.core.material.color.setHex(col); u.halo.material.color.setHex(col);
    const f = Math.sin(this.time * 40) * 0.8; u.wl.rotation.z = f; u.wr.rotation.z = -f;
    u.halo.material.opacity = this.invuln > 0 ? 0.5 + 0.5 * Math.sin(this.time * 30) : go ? 0.6 + 0.4 * Math.sin(this.time * 8) : 1;
    u.halo.scale.setScalar(go ? 1.2 + 0.25 * Math.sin(this.time * 8) : 0.9);
  }

  // ---- visuals each frame
  render() {
    const gm = this.gemMesh, m = this._m, q = this._q, s = this._s, p = this._p;
    const t = this.time, UP = this._up || (this._up = new THREE.Vector3(0, 1, 0));
    for (const g of this.gems) {
      if (g.state === 0) { s.set(0, 0, 0); p.set(0, -999, 0); }
      else {
        const big = g.v >= 25 ? 1.45 : g.v >= 10 ? 1.25 : g.v >= 5 ? 1.1 : 1;
        s.set(big, big, big);
        const bob = g.state === 1 ? Math.sin(t * 2.4 + g.phase) * 0.08 : 0;
        p.set(g.x, g.y + bob, g.z);
        q.setFromAxisAngle(UP, t * 1.8 + g.phase);
      }
      if (g.state === 0) q.identity();
      m.compose(p, q, s); gm.setMatrixAt(g.slot, m);
    }
    gm.instanceMatrix.needsUpdate = true;
    for (const tr of this.trails) tr.userData.tick(t);
    if (this.wick.userData.anim) this.wick.userData.anim(t);
    this.fr = (this.fr || 0) + 1; let turn = 0;
    for (const th of this.things) {
      turn++; if (th.mesh && th.mesh.visible && !th.asleep && !th.mesh.userData.far && !(th.mesh.userData.slow > 1 && (this.fr + turn) % th.mesh.userData.slow)) { const an = th.mesh.userData.anim; if (an) an(t); }
      if (th.kind === 'chest' || th.kind === 'ironchest') { const k = th.alive ? 0 : Math.min(1, (t - (th.openAt || 0)) / 0.6); th.mesh.userData.setOpen(k, t); if (th.alive) th.mesh.userData.shimmer(t); }
      else if (th.kind === 'dragon' && th.freed) {
        // a freed dragon bounces for joy, then flies off home
        const k = t - th.freed; th.kid.userData.tick(t * 1.5, 1);
        if (k > 1.4) { th.kid.position.y = (k - 1.4) * (k - 1.4) * 9; th.kid.position.x += 0.02; th.kid.rotation.y += 0.1; }
        if (k > 3.2) { th.mesh.visible = false; th.alive = false; th.freed = 0; th.dormant = true; }
        else if (th.cage) th.cage.userData.tick(t);
      }
    }
  }
}
