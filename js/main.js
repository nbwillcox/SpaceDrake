import * as THREE from 'three';
import { Input } from './input.js';
import { Session, STEP } from './session.js';
import { FlightSession } from './flight.js';
import { LEVELS, START_LEVEL, HUBS } from './levels/index.js';
import { Hud } from './hud.js';
import { UI } from './ui.js';
import { Save } from './save.js';
import { Audio as Snd } from './audio.js';
import { installMenus, applySettings } from './menus.js';
import { dragonForLevel, DRAGON } from './dragons.js';
import { buildSpec } from './levelgen.js';
import { patchMaterials } from './gfx/env.js';
import { Post } from './gfx/post.js';
import { Q, setQuality, setCard, affordable, stepDown, stepBack, stepUp, higher, keepStep, canvasPixels, scenePixels } from './gfx/quality.js';
import { Pace, Clock } from './gfx/pace.js';
import { preload, manifest, prefetch, stopPrefetch, keepOnly, needsOf } from './gfx/assets.js';
import { initSqueeze } from './gfx/squeeze.js';
import { makeNoise } from './gfx/light.js';
import { hookShadows } from './gfx/detail.js';
import { retier } from './gfx/mat.js';
import { dropSurf } from './gfx/struct.js';
import { measure, cardName, shortName, software } from './gfx/speed.js';
import { needs } from './gfx/needs.js';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c');
patchMaterials();
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = false;
initSqueeze(renderer); makeNoise(renderer); hookShadows(renderer);
const card = cardName(renderer), wanted = () => q.get('q') || Save.settings.quality || 'auto', screenPx = () => { const [w, h] = size(), p = Math.min(devicePixelRatio || 1, 2); return w * h * p * p; };
const known = setCard(card); let testing = null;   // resolves once this card's speed is known
setQuality(wanted(), screenPx());
const post = new Post(renderer); const applyQ = () => post.set({ msaa: Q.msaa, bloom: Q.bloom, ao: Q.ao, rays: Q.rays, fxaa: Q.fxaa, sharp: Q.sharp, lean: Q.lean }); applyQ();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
Input.init(canvas);

const hud = new Hud(null);
const dbg = document.getElementById('dbg');
let showDbg = q.has('dbg');

const App = window.SD = {
  THREE, renderer, camera, hud, UI, Save, Input, post, Q,
  session: null, paused: false, camLocked: false, busy: false,
  sfx: (t, e) => Snd.event(t, e), levels: LEVELS,

  // download what a level needs; the loading screen shows the realm's painting and a progress bar
  async ready(id, opts = {}) {
    if (testing) await testing; const def = LEVELS[id]; await manifest(); const spec = def.kind === 'flight' ? null : (opts.spec = buildSpec(def)), n = needs(def, spec, (d) => DRAGON[d]);
    if (spec && Save.cur && spec.entities.some((e) => e.t === 'roost')) n.models.push('nest');
    stopPrefetch(); if (!App.session) { keepOnly(n.models, n.tex); dropSurf(); }
    const t = performance.now(); await preload(n.models, n.tex, (f) => UI.progress(f)); if (showDbg) console.info('load files', Math.round(performance.now() - t), 'of', Math.round(performance.now())); return opts;
  },
  // graphics level picked in the settings menu: textures and materials follow on the next level load
  // while you play: fetch the files of the places you can go to next (from a hub every open portal, from a level its hub)
  async ahead(id) {
    const n = await needsOf(id); if (!n || !App.session || App.session.id !== id) return; const hub = App.hubFor(LEVELS[id]), go = n.next.length ? n.next : hub ? [hub] : [], done = (k) => (Save.cur && Save.level(k).done ? 1 : 0), m = new Set(), t = new Set();
    for (const k of [...go].sort((a, b) => done(a) - done(b))) { const q = await needsOf(k); if (q) { q.m.forEach((x) => m.add(x)); q.t.forEach((x) => t.add(x)); } }
    await prefetch(m, t);
  },
  setGraphics(mode) { setQuality(mode, screenPx()); regrade(); },
  // for the settings menu: which card is drawing, and what to do when it is none at all
  cardNote: () => (software(card) ? 'This browser is not using your graphics card. Turn on graphics acceleration in its settings.' : card ? 'Drawn by ' + shortName(card) : ''),

  make(id, opts) { return LEVELS[id].kind === 'flight' ? new FlightSession(App, id) : new Session(App, id, opts); },

  async goto(id, opts = {}) {
    if (App.busy) return;
    App.busy = true;
    await UI.transition(async () => {
      UI.close(); if (App.session) { App.session.dispose(); App.session = null; }
      UI.loading(LEVELS[id], App.worldName(LEVELS[id])); await App.ready(id, opts);
      if (App.session) { App.session.dispose(); App.session = null; }
      document.body.classList.remove('at-title'); App.session = App.make(id, opts); UI.progress(1); await App.warm(); UI.loaded();
      hud.bind(App.session.game);
      hud.setMode(App.session.spec.kind);
      hud.setLevel(App.session.spec.name);
      document.getElementById('hud').style.display = '';
      Snd.music(App.session.def.music || 'meadow');
      App.paused = false;
      const s = App.session.spec;
      hud.banner(s.name, App.worldName(s), 2800); setTimeout(() => App.ahead(id).catch(() => {}), 5000);
    });
    App.busy = false;
  },

  // compile shaders and upload textures behind the loading screen, so the first steps do not stutter
  // (compiled for the off-screen target they are drawn to, on the driver's own threads where the browser can)
  async warm() {
    const s = App.session, t = performance.now(), mark = (n) => { if (showDbg) console.info('load', n, Math.round(performance.now() - t)); }; App.warming = true; await new Promise((r) => setTimeout(r, 30)); try { s.render(1 / 60, 1); resize(); post.sizeFor(canvas.width, canvas.height, camera); mark('update'); renderer.setRenderTarget(post.main); const p = renderer.compileAsync(s.scene, camera); renderer.setRenderTarget(null); await Promise.race([p, new Promise((r) => setTimeout(r, 15000))]); mark('shaders'); if (App.session === s) post.render(s.scene, camera, 0); } catch (e) { console.warn('warm-up', e); }
    mark('first frame'); App.warming = false; pace.settle(); clock.set(performance.now()); App.warmMs = Math.round(performance.now() - t);
  },

  // the title is a painting, so it is on screen at once; nothing heavy is loaded until a game starts
  title(initial) {
    UI.close(); UI.loaded(); App.paused = false; if (App.session) { App.session.dispose(); App.session = null; }
    document.body.classList.add('at-title'); document.getElementById('hud').style.display = 'none';
    Snd.music('title'); if (initial) Menus.splash(); else Menus.title();
    // a head start while the menu is up: everything the next place needs, so Play opens it almost at once
    const s = Save.slots()[Save.lastSlot()], id = (s && s.hub && LEVELS[s.hub] && s.hub) || 'm_hub';
    Promise.resolve(testing).then(() => needsOf(id)).then((n) => { if (!App.session && !App.busy && n) return preload(n.m, n.t); }).catch(() => {});
  },

  beginSlot() {
    const go = () => App.goto((Save.cur && Save.cur.hub) || 'm_hub');
    // an older save was upgraded on load: say plainly what was kept and what was reset, once
    if (Save.migratedFrom) {
      const n = UI.el('div');
      n.innerHTML = `<h1>Bigger adventure!</h1><p class="sub">The worlds have been rebuilt, with new secrets, side missions and lost dragons to find.</p><p class="sub">Your Elders, Sunstones, finished levels and settings are all safe.<br>Gems have been laid out afresh, so the gem counts start again.</p><p class="hint">Press A / Enter to play</p>`;
      const ok = () => { Save.clearMigrated(); UI.close(); go(); };
      UI.custom(n, ok, ok);
    } else go();
  },
  continueGame() { Save.start(Save.lastSlot()); App.beginSlot(); },

  // Finale: story beats, then credits with your totals, then back to the title.
  onEnding(session) {
    session.commit(true);
    if (Save.cur) { Save.cur.completed = true; Save.flush(); }
    Snd.music('victory');
    const T = Save.totals();
    const pages = [
      `<h1>Warlord Gloam falls!</h1><p class="sub">The crystal Elders wake, one by one, and the stolen treasure rains back over the realm.</p><p class="hint">Press A / Enter</p>`,
      `<h1>Thank you, Cinder!</h1><p class="sub">Wick glows brighter than ever. The six realms are safe again.</p><p class="hint">Press A / Enter</p>`,
    ];
    let i = 0;
    const show = () => {
      if (i < pages.length) { const n = UI.el('div'); n.innerHTML = pages[i++]; UI.custom(n, null, show); return; }
      const n = UI.el('div');
      n.innerHTML = `<div class="credits"><div class="roll">
        <h1 class="logo">SPACEDRAKE</h1>
        <p>A dragon adventure</p><p>&nbsp;</p>
        <h2>You collected</h2><p>${T.gems} gems</p><p>${T.elders} Elders rescued</p><p>${T.sunstones} Sunstones</p><p>&nbsp;</p>
        <h2>Starring</h2><p>Cinder, the little dragon</p><p>Wick, the firefly</p><p>&nbsp;</p>
        <h2>Made with</h2><p>Three.js (MIT licence)</p><p>Models, paintings and music made for this game<br>with ComfyUI and Blender</p><p>&nbsp;</p>
        <h2>Made for MJ</h2><p>&nbsp;</p><p>Thanks for playing!</p>
      </div></div><p class="hint">Press A / Enter to return to the title</p>`;
      UI.custom(n, null, () => { UI.close(); App.title(false); });
    };
    show();
  },

  onGameOver(session) {
    Menus.gameOver(session, () => { UI.close(); App.goto(session.id); }, () => { UI.close(); const hub = App.hubFor(session.spec); App.goto(hub && LEVELS[hub] ? hub : session.id, { fromLevel: session.id }); });
  },

  worldName(spec) { return ({ mossgate: 'Mossgate Meadows', brightforge: 'Brightforge Vale', mistral: 'Mistral Heights', glimmerdeep: 'Glimmerdeep', duskmarket: 'Duskmarket', keep: "Gloam's Keep" })[spec.world] || ''; },

  hubFor(spec) { return HUBS[spec.world]; },

  // Level exit reached: save, show results, return to the hub.
  onExit(session) {
    session.commit(true);
    const S = session.game.state;
    const node = UI.el('div');
    const row = (k, v, n, full) => `<span class="k">${k}</span><span class="v ${full ? 'full' : ''}">${v}</span><span class="n">${n}</span>`;
    const t = Math.round(session.time), mm = String(Math.floor(t / 60)), ss = String(t % 60).padStart(2, '0');
    node.innerHTML = `<h1>${session.def.winTitle || session.spec.name + ' complete!'}</h1><p class="sub">${App.worldName(session.spec)}</p>
      <div class="stats">${row('Gems', S.gems, '/ ' + S.gemsTotal, S.gems >= S.gemsTotal)}${row('Elders rescued', S.elders, '/ ' + S.eldersTotal, S.elders >= S.eldersTotal)}${S.secretsTotal ? row('Secrets found', S.secrets, 'of ' + S.secretsTotal, S.secrets >= S.secretsTotal) : ''}${session.game.mList.length ? row('Side missions', session.game.missionsDone.size, 'of ' + session.game.mList.length, session.game.missionsDone.size >= session.game.mList.length) : ''}${S.dragonsTotal ? row('Lost dragon', S.dragons ? 'Home!' : 'Still hiding', '', S.dragons >= S.dragonsTotal) : ''}${S.enemies ? row('Monsters cleared', S.kills, '/ ' + S.enemies, S.kills >= S.enemies) : ''}${row('Time', mm + ':' + ss, '')}</div>
      ${S.secretsTotal && S.secrets < S.secretsTotal && Save.cur && Save.cur.settings.cozy ? '<p class="sub">Come back any time: Wick will lean toward a secret you missed.</p>' : ''}
      <p class="hint">Press A / Enter to continue</p>`;
    const go = () => { UI.close(); App.leave(session); };
    UI.custom(node, go, go);
  },

  onFlightDone(session) {
    session.commit(true);
    const st = session.stats, ok = st.rings >= st.ringsTotal * 0.6 && st.targets >= st.targetsTotal * 0.5;
    const perfect = st.rings === st.ringsTotal && st.targets === st.targetsTotal;
    // a lost dragon rides along the flight levels that have one: every ring (or every lantern on the Smoke Run) wins it
    const fd = dragonForLevel(session.id), won = fd && (session.id === 'b5_smoke' ? st.targets === st.targetsTotal : st.rings === st.ringsTotal);
    const fresh = won && !Save.hasDragon(fd.id), ms = fresh ? Save.addDragon(fd.id) : null;
    if (fresh) Snd.sfx('dragon');
    const node = UI.el('div');
    const row = (k, v, n, full) => `<span class="k">${k}</span><span class="v ${full ? 'full' : ''}">${v}</span><span class="n">${n}</span>`;
    const t = Math.round(session.time), mm = String(Math.floor(t / 60)), ss = String(t % 60).padStart(2, '0');
    node.innerHTML = `<h1>${session.spec.name} complete!</h1><p class="sub">${App.worldName(session.spec)}</p>
      <div class="stats">${row('Rings', st.rings, '/ ' + st.ringsTotal, st.rings === st.ringsTotal)}${row('Lanterns lit', st.targets, '/ ' + st.targetsTotal, st.targets === st.targetsTotal)}${row('Gems', st.gems, '/ ' + session.gemTotalValue, false)}${row('Time', mm + ':' + ss, '')}</div>
      <p class="sub">${perfect ? 'Perfect flight!' : ok ? 'An Elder is grateful: rescued!' : 'Get 60% of the rings and half the lanterns to rescue the Elder.'}</p>
      ${fd ? `<p class="sub">${fresh ? `${fd.name} flew home with you!  &ldquo;${fd.line}&rdquo;${ms ? '<br>Unlocked: ' + ms.label : ''}` : Save.hasDragon(fd.id) ? `${fd.name} is safe in the nest.` : 'A lost little dragon is watching: ' + fd.hint.split(': ')[1]}</p>` : ''}
      <p class="hint">Press A / Enter to continue</p>`;
    const go = () => { UI.close(); App.leave(session); };
    UI.custom(node, go, go);
  },

  leave(session) {
    const hub = App.hubFor(session.spec);
    if (hub && LEVELS[hub]) App.goto(hub, { fromLevel: session.id });
    else App.goto(session.id);
  },

  onPortal(session, target) {
    if (!LEVELS[target]) { session.game.toast('Coming soon!', 2.5); return; }
    session.commit(false);
    App.goto(target, { fromLevel: session.id });
  },

  pause() {
    const s = App.session; if (!s || App.busy) return;
    App.paused = true;
    const hub = App.hubFor(s.spec);
    const items = [
      { label: 'Resume', action: () => App.resume() },
      { label: 'Restart level', action: () => { UI.close(); App.paused = false; App.goto(s.id); } },
    ];
    if (hub && hub !== s.id) items.push({ label: 'Leave level', sub: 'Gems and Elders you found are kept', action: () => { s.commit(false); UI.close(); App.paused = false; App.goto(hub, { fromLevel: s.id }); } });
    items.push({ label: 'Lost dragons', value: () => `${Save.dragons().length} / ${Menus.dragonCount}`, action: () => Menus.dragons(() => App.pause()) });
    if (Save.unlocked().length) items.push({ label: "Cinder's colours", action: () => Menus.colours(() => App.pause()) });
    items.push({ label: 'Settings', action: () => Menus.settings(() => App.pause()) });
    items.push({ label: 'How to play', action: () => Menus.help(() => App.pause()) });
    items.push({ label: 'Quit to title', action: () => { s.commit(false); Save.flush(); App.title(false); } });
    UI.menu({ title: 'Paused', subtitle: s.spec.name, items, onBack: () => App.resume() });
  },
  resume() { UI.close(); App.paused = false; },
};

// ---------- main loop
const clock = new Clock(performance.now());
function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = clock.tick(now);
  const dt = Math.min(0.1, rawDt);
  const inp = Input.poll();
  const s = App.session;
  adaptScale(rawDt, !!s && !App.warming && !App.busy);
  if (inp.usingPad && inp.buttons.some((b) => b)) Snd.unlock();
  const hintEl = document.getElementById('hint'); if (hintEl) hintEl.style.display = (inp.usingPad || inp.locked) ? 'none' : '';
  if (UI.active()) UI.update(inp);
  else if (s && !App.busy && inp.pausePressed) App.pause();
  if (s && !App.warming) {
    const live = !App.paused && !UI.active() && !App.busy && !s.attract;
    if (live) s.advance(dt, inp);
    else s.acc = 0;
    // held voices follow the game state every frame, so they stop on pause, death, menus and level exit
    if (live) { Snd.flame(s.flaming()); Snd.charge(s.charging()); } else Snd.hush();
    s.render(dt, s.acc / STEP);
    hud.update();
    if (s.stats) hud.flight(s.stats);
    resize(); renderer.info.reset();
    post.render(s.scene, camera, now / 1000);
  }
  if (showDbg) updateDbg();
}

// Adaptive resolution: keep roughly 60 fps on weak laptop GPUs and 4K TVs by trading pixels for frames.
function size() { return [canvas.clientWidth || innerWidth || 1280, canvas.clientHeight || innerHeight || 720]; }
function canvasRatio() { const [w, h] = size(); return Math.min(devicePixelRatio || 1, 2, Math.sqrt(canvasPixels() / (w * h))); }
// post.scale: how much of the canvas resolution the 3D scene is drawn with
const fit = (px) => { const [w, h] = size(), p = canvasRatio(); return Math.min(1, Math.sqrt(px / (w * h * p * p))); };
const scaleMax = () => fit(scenePixels());
// a new graphics level takes hold at once: effects, picture size, shadows, plants and grass (textures follow on the next level)
function regrade() { applyQ(); post.scale = Math.min(scaleMax(), Q.mode === 'auto' ? fit(affordable()) : 1); const s = App.session; if (!s) return; if (s.env && s.env.regrade) s.env.regrade(); if (s.decor && s.decor.userData.regrade) s.decor.userData.regrade(); retier(); s.scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (!m.isShaderMaterial) m.needsUpdate = true; }); }
const pace = new Pace(); let lastMax = 0;
function adaptScale(rawDt, drawing) {
  const max = scaleMax(); if (max !== lastMax) { if (post.scale >= lastMax - 0.001) post.scale = Q.mode === 'auto' ? Math.min(max, fit(affordable())) : max; lastMax = max; }
  if (rawDt > 0.2 && (document.hidden || !document.hasFocus())) return;   // a window in the background is slowed down by the browser, not by the card
  if (!drawing) { if (!App.busy && !App.session) pace.rest(rawDt); return; }
  const auto = Q.mode === 'auto', act = pace.tick(rawDt, post.scale, max, auto, Q.name === 'low', Math.min(max, auto ? fit(Q.floor) : Math.max(max * 0.7, fit(Q.floor))), auto && higher(screenPx())); if (!act) return;
  if (act === 'keep') return keepStep();
  if (act === 'up') { stepUp(); regrade(); return; }
  if (act === 'down') { stepDown(); regrade(); } else if (act === 'undo') { stepBack(); regrade(); } else post.scale = act.pr;
}

function resize() {
  const [w, h] = size(), pr = canvasRatio();
  if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) { renderer.setPixelRatio(pr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
}

function updateDbg() {
  const s = Input.state, p = App.session && App.session.player;
  dbg.textContent =
    `pad: ${s.padName || 'none'}${s.usingPad ? ' (active)' : ''}\n` +
    `${shortName(card)}\n${Q.name}/${Q.mode}  ${post.w}x${post.h} on ${canvas.width}x${canvas.height}  ${pace.ms.toFixed(1)} ms  calls ${renderer.info.render.calls}  tris ${(renderer.info.render.triangles / 1000).toFixed(0)}k\n` +
    `move ${s.mx.toFixed(2)},${s.my.toFixed(2)}  cam ${s.csx.toFixed(2)},${s.csy.toFixed(2)}\n` +
    `btn ${s.buttons.join('')}\naxes ${s.axes.map((a) => a.toFixed(2)).join(' ')}\n` +
    (p ? `pos ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} spd ${p.speedH.toFixed(1)} vy ${p.vy.toFixed(1)}\n${p.onGround ? 'GROUND ' : ''}${p.gliding ? 'GLIDE ' : ''}${p.charging ? 'CHARGE ' : ''}${p.sliding ? 'SLIDE ' : ''}` : '');
}
addEventListener('keydown', (e) => { if (e.code === 'F3') { showDbg = !showDbg; dbg.style.display = showDbg ? 'block' : 'none'; } });
dbg.style.display = showDbg ? 'block' : 'none';

// headless stepping for tests: SD.step(120, {my:1})
App.step = (n = 1, inp = {}) => {
  const s = App.session; const base = { mx: 0, my: 0, jumpHeld: false, lookHeld: false };
  for (let i = 0; i < n; i++) {
    Object.assign(s.pending, { jumpPressed: !!(inp.jumpPressed && i === 0), flamePressed: !!(inp.flamePressed && i === 0), chargePressed: !!(inp.chargePressed && i === 0) });
    s.simStep(Object.assign(base, inp));
  }
  s.acc = 0; s.lastInp = Object.assign({ csx: 0, csy: 0, cdx: 0, cdy: 0 }, base, inp); s.render(STEP, 1); hud.update(); if (s.stats) hud.flight(s.stats); resize(); renderer.info.reset(); post.render(s.scene, camera, s.time);
};

// the graphics driver was reset (sleep, a driver update, switching cards): start again from the last save rather than show a black world
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); App.paused = true; if (App.session) { try { App.session.commit(false); Save.flush(); } catch (x) { /* nothing to save */ } } });
canvas.addEventListener('webglcontextrestored', () => location.reload());

// ---------- boot
const Menus = installMenus(App);
App.Menus = Menus; App.Snd = Snd;
async function boot() {
  if (!known) testing = measure(renderer).then((s) => { setCard(card, s); if (wanted() === 'auto' && !App.session) { setQuality('auto', screenPx()); regrade(); } }).catch(() => {}).finally(() => { testing = null; });
  applySettings(); if (q.get('level')) { UI.cover(false); UI.loading(null); }
  for (const ev of ['keydown', 'mousedown', 'pointerdown', 'touchstart']) addEventListener(ev, () => Snd.unlock(), { passive: true });
  Input.onUnlock = () => { if (App.session && !App.paused && !UI.active() && !App.busy && !App.session.attract) App.pause(); };
  const dev = q.get('level');
  if (dev) {
    const used = Save.slots().findIndex((x) => x);
    Save.start(used >= 0 ? used : 0);
    const o = await App.ready(dev), t0 = performance.now(); App.session = App.make(dev, o); if (showDbg) console.info('load build', Math.round(performance.now() - t0)); await App.warm(); UI.loaded();
    hud.bind(App.session.game); hud.setMode(App.session.spec.kind); hud.setLevel(App.session.spec.name);
    hud.banner(App.session.spec.name, App.worldName(App.session.spec));
    Snd.music(App.session.def.music || 'meadow');
  } else {
    App.title(true);
  }
  UI.cover(false);
  requestAnimationFrame((n) => { clock.set(n); frame(n); });
}
document.getElementById('hint').addEventListener('click', () => canvas.requestPointerLock && canvas.requestPointerLock());
UI.cover(true);
boot();
