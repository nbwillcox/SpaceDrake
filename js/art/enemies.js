// Enemy art: eleven distinct silhouettes, cel-shaded with ink outlines (see kit.js).
// Material language: METAL enemies (shield, roller) are steel blue-grey with rivets and bands: charge them.
// WOOD enemies (thornback 'spiked', totem) are bark brown with pale masks and thorns: burn them.
// Each kind is built once and cloned, so a level full of them shares geometry and materials.
// Contract with game.js: group.userData.body (bobs in y), .legs (two foot meshes whose z swings),
// and for the spitter .head (group scaled to telegraph a shot). Keep body radius near 0.4 (brute 0.8).
import * as THREE from 'three';
import { T, Bm, mesh, ico, sph, cone, cyl, ink, eye, brow, bake } from './kit.js';

const TAU = Math.PI * 2;

// Two feet that the game swings fore/aft; each gets little toe claws.
function feet(g, color, claw, x = 0.2, y = 0.1, s = 1) {
  const legs = [];
  for (const sx of [-1, 1]) {
    const fg = new THREE.Group(); fg.position.set(x * sx, y, 0.1);
    const f = mesh(ico(0.11 * s, 1), T(color)); f.scale.set(1, 0.6, 1.45);
    fg.add(ink(f, 0.12));
    for (const dx of [-0.045, 0, 0.045]) { const c = mesh(cone(0.017 * s, 0.06 * s, 4), T(claw), dx * s, -0.003, 0.17 * s); c.rotation.x = Math.PI / 2; fg.add(c); }
    bake(fg);
    g.add(fg); legs.push(fg);
  }
  g.userData.legs = legs;
}

const arm = (body, color, x, y, z, s = 1) => {
  const a = mesh(ico(0.085 * s, 1), T(color), x, y, z); a.scale.set(0.9, 1.25, 0.9); a.rotation.z = -0.5 * Math.sign(x) * -1;
  body.add(a); return a;
};

const mouth = (body, y, z, w, fangs = true) => {
  const m = mesh(sph(0.1, 10, 6), Bm(0x2a0f1c), 0, y, z); m.scale.set(w, 0.5, 0.5); body.add(m);
  if (fangs) for (const s of [-1, 1]) { const f = mesh(cone(0.022, 0.07, 4), T(0xfff6dc), 0.045 * w * s * 1.6, y + 0.03, z + 0.045); f.rotation.x = Math.PI; body.add(f); }
};

const blob = (color, r = 0.42, sx = 1, sy = 0.92, sz = 1.1, y = 0.5) => {
  const b = mesh(ico(r, 2), T(color), 0, y, 0); b.scale.set(sx, sy, sz); return ink(b, 0.06);
};

function build(kind) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  g.userData.body = body;

  if (kind === 'stroller') {
    body.add(blob(0xe0703a));
    const belly = mesh(ico(0.3, 1), T(0xffd9a0), 0, 0.42, 0.14); belly.scale.set(0.8, 0.85, 0.7); body.add(belly);
    for (const s of [-1, 1]) {
      eye(body, 0.155 * s, 0.64, 0.33, 0.78, 0x3a2410);
      brow(body, 0.155 * s, 0.75, 0.37, 0.12, T(0x7a3a20), 0.45, s);
      const h = mesh(cone(0.07, 0.24, 5), T(0xf6e3b4), 0.22 * s, 0.93, 0.0); h.rotation.z = -0.35 * s; h.rotation.x = -0.15; body.add(h);
      arm(body, 0xc9582a, 0.4 * s, 0.45, 0.14);
    }
    mouth(body, 0.45, 0.4, 1.2);
    for (let i = -1; i <= 1; i++) { const t = mesh(cone(0.035, 0.14, 4), T(0x7a3a20), i * 0.07, 0.92, -0.12); t.rotation.x = -0.4; body.add(t); }
    const tail = mesh(ico(0.09, 1), T(0xc9582a), 0, 0.3, -0.45); body.add(tail);
    feet(g, 0x7a3a20, 0xf6e3b4);
  } else if (kind === 'shield') {
    body.add(blob(0x7f8fa8));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; body.add(mesh(sph(0.035, 5, 4), T(0xd3deee), Math.cos(a) * 0.42, 0.34, Math.sin(a) * 0.46)); }
    const band = mesh(new THREE.TorusGeometry(0.43, 0.035, 5, 14), T(0x3c4558), 0, 0.34, 0); band.rotation.x = Math.PI / 2; band.scale.set(1, 1.1, 1); body.add(band);
    // dome helmet with nose guard and plume
    const helm = mesh(new THREE.SphereGeometry(0.34, 12, 7, 0, TAU, 0, Math.PI * 0.55), T(0xb8c4d8), 0, 0.66, 0.0); helm.scale.set(1.12, 1, 1.15); body.add(ink(helm, 0.07));
    const rim = mesh(new THREE.TorusGeometry(0.36, 0.03, 5, 14), T(0x8794ad), 0, 0.64, 0.02); rim.rotation.x = Math.PI / 2; rim.scale.set(1.12, 1.15, 1); body.add(rim);
    const plume = mesh(cone(0.08, 0.34, 5), T(0xe0408f), 0, 1.06, -0.1); plume.rotation.x = -0.6; body.add(plume);
    const nose = mesh(cone(0.04, 0.2, 4), T(0x8794ad), 0, 0.55, 0.38); nose.rotation.x = Math.PI; body.add(nose);
    for (const s of [-1, 1]) eye(body, 0.14 * s, 0.56, 0.31, 0.6, 0x2a1f5a);
    // round shield: dome boss, rim, rivets
    const sh = new THREE.Group(); sh.position.set(0, 0.52, 0.56); body.add(sh);
    const disc = mesh(cyl(0.5, 0.5, 0.1, 14).rotateX(Math.PI / 2), T(0xb8c4d8)); sh.add(ink(disc, 0.04));
    const edge = mesh(new THREE.TorusGeometry(0.5, 0.045, 6, 18), T(0x7d89a3), 0, 0, 0.0); sh.add(edge);
    sh.add(mesh(sph(0.15, 10, 6), Bm(0x7ff0ff), 0, 0, 0.07));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; sh.add(mesh(sph(0.03, 5, 4), T(0x7d89a3), Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.06)); }
    for (const s of [-1, 1]) arm(body, 0x66758e, 0.42 * s, 0.4, 0.2);
    feet(g, 0x3c4558, 0xb8c4d8);
  } else if (kind === 'spiked') {
    // Thornback: a bark-brown lump behind a pale carved mask, bristling with thorns (wood: burn it)
    body.add(blob(0x8a5a33));
    for (let i = 0; i < 11; i++) {
      const a = (i / 10) * 4.4 - 2.2, row = i % 2;
      const sp = mesh(cone(0.075 - row * 0.012, 0.46 - row * 0.1, 5), T(row ? 0xd9c08a : 0xefe0b0), Math.sin(a) * 0.36, 0.84 + Math.cos(a) * 0.12 - row * 0.1, -0.08 - Math.abs(a) * 0.05);
      sp.rotation.z = -a * 0.55; sp.rotation.x = -0.35; body.add(sp);
    }
    const mask = mesh(ico(0.3, 1), T(0xe6cf9a), 0, 0.56, 0.3); mask.scale.set(1.0, 1.15, 0.32); body.add(ink(mask, 0.07));
    for (const s of [-1, 1]) {
      const hole = mesh(sph(0.075, 8, 6), Bm(0x2a1608), 0.12 * s, 0.63, 0.4); hole.scale.set(1.2, 0.8, 0.5); hole.rotation.z = 0.35 * s; body.add(hole);
      body.add(mesh(sph(0.03, 6, 5), Bm(0xffb23e), 0.12 * s, 0.63, 0.43));
      const claw = arm(body, 0x6b4423, 0.42 * s, 0.42, 0.18);
      for (const dx of [-0.03, 0.03]) claw.add(mesh(cone(0.018, 0.08, 4), T(0xefe0b0), dx, -0.08, 0.04));
      const leaf = mesh(ico(0.08, 0), T(0x4f8f3a), 0.3 * s, 0.9, 0.05); leaf.scale.set(1.4, 0.4, 0.8); body.add(leaf);
    }
    for (let i = -2; i <= 2; i++) body.add(mesh(new THREE.BoxGeometry(0.035, 0.12, 0.02), Bm(0x2a1608), i * 0.06, 0.42, 0.405));
    feet(g, 0x5e3f24, 0xefe0b0);
  } else if (kind === 'hopper') {
    const b = mesh(ico(0.38, 2), T(0x4fcf5a), 0, 0.4, 0); b.scale.set(1.12, 0.82, 1.2); body.add(ink(b, 0.06));
    for (const [x, z] of [[-0.14, -0.08], [0.18, -0.2], [0.02, 0.05]]) { const sp = mesh(ico(0.06, 1), T(0x2f9f46), x, 0.65, z); sp.scale.y = 0.5; body.add(sp); }
    // throat pouch + wide mouth
    const pouch = mesh(ico(0.17, 1), T(0xff8fa6), 0, 0.28, 0.4); pouch.scale.set(1, 0.8, 0.8); body.add(pouch);
    mouth(body, 0.4, 0.4, 2.1, false);
    // bulging eyes with heavy lids
    for (const s of [-1, 1]) {
      const bump = mesh(ico(0.13, 1), T(0x4fcf5a), 0.2 * s, 0.7, 0.16); body.add(ink(bump, 0.1));
      eye(body, 0.2 * s, 0.73, 0.22, 0.95, 0x9a6a14);
      const lid = mesh(new THREE.SphereGeometry(0.105, 10, 6, 0, TAU, 0, Math.PI * 0.42), T(0x3fae4a), 0.2 * s, 0.735, 0.222); lid.rotation.x = 0.35; lid.scale.setScalar(1.02); body.add(lid);
      // folded hind legs
      const th = mesh(ico(0.14, 1), T(0x3fae4a), 0.34 * s, 0.22, -0.2); th.scale.set(0.7, 1, 1.4); body.add(ink(th, 0.09));
      const ft = mesh(ico(0.1, 1), T(0x2f9f46), 0.36 * s, 0.06, 0.02); ft.scale.set(0.9, 0.45, 1.8); body.add(ft);
      body.add(mesh(ico(0.07, 1), T(0x3fae4a), 0.3 * s, 0.14, 0.4));
    }
  } else if (kind === 'spitter') {
    // bendy stalk of three tilted segments with leaves at the base
    const seg = (y, r0, r1, h, tx) => { const s = mesh(cyl(r0, r1, h, 6), T(0x2b8f4d), tx, y, 0); s.rotation.z = -tx * 0.9; g.add(s); return s; };
    seg(0.2, 0.17, 0.14, 0.4, 0); seg(0.55, 0.14, 0.11, 0.4, 0.03); seg(0.88, 0.11, 0.1, 0.34, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4, leaf = mesh(cone(0.13, 0.62, 4), T(0x3fae4a), Math.cos(a) * 0.2, 0.15, Math.sin(a) * 0.2);
      leaf.scale.z = 0.3; leaf.rotation.y = -a; leaf.rotation.z = -1.15; g.add(leaf);
    }
    const head = new THREE.Group(); head.position.y = 1.05; body.add(head);
    head.add(ink(mesh(ico(0.3, 2), T(0xe0408f)), 0.07));
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; head.add(mesh(sph(0.045, 6, 5), T(0xff8fc0), Math.cos(a) * 0.19, 0.17 + Math.sin(a * 2) * 0.07, Math.sin(a) * 0.19)); }
    // petal collar behind the head
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU, p = mesh(cone(0.11, 0.34, 4), T(i % 2 ? 0xffb83e : 0xff8a2a), Math.cos(a) * 0.3, -0.04, Math.sin(a) * 0.3);
      p.scale.z = 0.35; p.rotation.y = -a; p.rotation.z = -1.0; head.add(p);
    }
    // open mouth: dark throat with a ring of teeth
    const tube = mesh(cyl(0.12, 0.17, 0.3, 8).rotateX(Math.PI / 2), T(0x7a1f4a), 0, -0.02, 0.3); head.add(ink(tube, 0.06));
    head.add(mesh(sph(0.1, 8, 6), Bm(0x1a0710), 0, -0.02, 0.45));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, t = mesh(cone(0.02, 0.07, 4), T(0xfff6dc), Math.cos(a) * 0.14, -0.02 + Math.sin(a) * 0.14, 0.45); t.rotation.x = Math.PI / 2; head.add(t); }
    for (const s of [-1, 1]) { eye(head, 0.13 * s, 0.18, 0.2, 0.62, 0x2a1030); brow(head, 0.13 * s, 0.27, 0.23, 0.1, T(0x7a1f4a), 0.45, s); }
    g.userData.head = head;
  } else if (kind === 'thief') {
    body.add(blob(0x7d8fb5, 0.3, 1, 0.9, 1.15, 0.42));
    // hood pulled over the head, face shadowed, glowing eyes
    const hood = mesh(cone(0.27, 0.5, 8), T(0x3b3560), 0, 0.82, -0.04); hood.rotation.x = -0.25; body.add(ink(hood, 0.07));
    const face = mesh(sph(0.2, 10, 8), Bm(0x15101f), 0, 0.58, 0.17); face.scale.set(1.1, 0.85, 0.7); body.add(face);
    for (const s of [-1, 1]) {
      const e = mesh(sph(0.045, 8, 6), Bm(0xffe14a), 0.09 * s, 0.6, 0.29); e.scale.set(1.3, 0.8, 0.6); e.rotation.z = -0.35 * s; body.add(e);
      const ear = mesh(cone(0.05, 0.2, 4), T(0x7d8fb5), 0.2 * s, 0.7, -0.04); ear.rotation.z = -0.8 * s; body.add(ear);
      arm(body, 0x5a6a90, 0.3 * s, 0.4, 0.1, 0.9);
    }
    body.add(mesh(new THREE.BoxGeometry(0.46, 0.05, 0.2), T(0x1b1730), 0, 0.5, 0.22));
    // striped tail curling behind
    for (let i = 0; i < 5; i++) {
      const sgm = mesh(ico(0.07 - i * 0.004, 1), T(i % 2 ? 0x2c2744 : 0xb7c3de), 0, 0.28 + i * 0.07, -0.32 - Math.sin(i * 0.55) * 0.14);
      body.add(sgm);
    }
    // loot sack with a coin poking out
    const sack = mesh(ico(0.24, 2), T(0xc9a55c), 0.0, 0.52, -0.36); sack.scale.set(1, 1.05, 0.95); body.add(ink(sack, 0.07));
    const knot = mesh(cone(0.07, 0.18, 5), T(0xa8863f), 0, 0.77, -0.36); body.add(knot);
    const coin = mesh(cyl(0.09, 0.09, 0.025, 10).rotateX(Math.PI / 2), Bm(0xffd23e), 0.06, 0.74, -0.3); coin.rotation.y = 0.5; body.add(coin);
    feet(g, 0x3f4a66, 0xb7c3de, 0.15, 0.09, 0.85);
  } else if (kind === 'brute') {
    // hulking torso, small sunk head, big fists and shoulder boulders
    const torso = mesh(ico(0.78, 2), T(0x8a5f4a), 0, 0.85, -0.04); torso.scale.set(1.08, 0.95, 1.0); body.add(ink(torso, 0.05));
    const belly = mesh(ico(0.5, 1), T(0xc99a7a), 0, 0.7, 0.28); belly.scale.set(0.9, 0.9, 0.55); body.add(belly);
    const head = new THREE.Group(); head.position.set(0, 1.4, 0.28); body.add(head);
    head.add(ink(mesh(ico(0.36, 2), T(0x9c6d56)), 0.07));
    const ridge = mesh(cyl(0.07, 0.07, 0.62, 6), T(0x6b4636), 0, 0.12, 0.28); ridge.rotation.z = Math.PI / 2; head.add(ridge);
    for (const s of [-1, 1]) {
      eye(head, 0.14 * s, 0.04, 0.27, 0.62, 0xc03a1f);
      brow(head, 0.14 * s, 0.14, 0.31, 0.16, T(0x4a2f22), 0.5, s);
      const tusk = mesh(cone(0.05, 0.26, 5), T(0xf2e6c4), 0.13 * s, -0.2, 0.3); tusk.rotation.x = -0.4; head.add(tusk);
      const hn = mesh(cone(0.09, 0.4, 5), T(0xe8d6a8), 0.26 * s, 0.34, 0.0); hn.rotation.z = -0.55 * s; head.add(hn);
      // shoulder boulder + fist
      const pad = mesh(ico(0.34, 1), T(0x7a7a86), 0.82 * s, 1.2, 0.0); pad.scale.y = 0.85; body.add(ink(pad, 0.07));
      const fist = mesh(ico(0.3, 1), T(0x9c6d56), 0.92 * s, 0.5, 0.16); body.add(ink(fist, 0.07));
      const fore = mesh(cyl(0.15, 0.2, 0.55, 6), T(0x8a5f4a), 0.88 * s, 0.85, 0.08); fore.rotation.z = 0.12 * s; body.add(fore);
    }
    const jaw = mesh(ico(0.2, 1), T(0x6b4636), 0, -0.2, 0.26); jaw.scale.set(1.5, 0.5, 0.9); head.add(jaw);
    // belt of bones and a loincloth
    const belt = mesh(new THREE.TorusGeometry(0.62, 0.05, 5, 14), T(0xf2e6c4), 0, 0.42, 0); belt.rotation.x = Math.PI / 2; body.add(belt);
    body.add(mesh(new THREE.BoxGeometry(0.5, 0.36, 0.06), T(0xa83a3a), 0, 0.26, 0.56));
    feet(g, 0x3f2c22, 0xe8d6a8, 0.4, 0.18, 1.7);
  } else if (kind === 'masker') {
    // Lampwright bandit: a brown cloak behind a pale carved wooden mask, a paper lantern on a stick (wood: burn it)
    body.add(blob(0x7a5a3a, 0.34, 1, 1.0, 1.05, 0.46));
    const hood = mesh(cone(0.3, 0.52, 8), T(0x5e3f24), 0, 0.9, -0.04); hood.rotation.x = -0.2; body.add(ink(hood, 0.07));
    const mask = mesh(ico(0.26, 1), T(0xead9a8), 0, 0.62, 0.26); mask.scale.set(0.95, 1.2, 0.3); body.add(ink(mask, 0.07));
    for (const s of [-1, 1]) { const hole = mesh(sph(0.06, 8, 6), Bm(0x2a1608), 0.1 * s, 0.68, 0.34); hole.scale.set(1.3, 0.7, 0.5); hole.rotation.z = -0.3 * s; body.add(hole); body.add(mesh(sph(0.025, 6, 5), Bm(0xffd23e), 0.1 * s, 0.68, 0.37)); arm(body, 0x5e3f24, 0.34 * s, 0.42, 0.12, 0.9); }
    body.add(mesh(new THREE.BoxGeometry(0.16, 0.035, 0.02), Bm(0x2a1608), 0, 0.5, 0.345));
    const pole = mesh(cyl(0.02, 0.02, 0.9, 4), T(0x5e3f24), 0.42, 0.8, 0.2); pole.rotation.z = -0.35; body.add(pole);
    const lamp = mesh(ico(0.13, 1), Bm(0xffb23e), 0.58, 1.16, 0.2); lamp.scale.y = 1.25; body.add(lamp);
    feet(g, 0x3f2c22, 0xead9a8, 0.16, 0.09, 0.9);
  } else if (kind === 'knight') {
    // Iron knight: a walking suit of riveted plate with a visor slit and one cyan eye. All metal: ram it.
    const torso = mesh(ico(0.72, 2), T(0x7f8fa8), 0, 0.85, 0); torso.scale.set(1.05, 1.0, 0.95); body.add(ink(torso, 0.05));
    const plate = mesh(ico(0.5, 1), T(0xa9b8d0), 0, 0.8, 0.3); plate.scale.set(0.95, 0.9, 0.5); body.add(plate);
    const helm = new THREE.Group(); helm.position.set(0, 1.5, 0.1); body.add(helm);
    helm.add(ink(mesh(new THREE.SphereGeometry(0.36, 12, 8), T(0x66758e)), 0.07), mesh(new THREE.BoxGeometry(0.5, 0.09, 0.2), Bm(0x10141f), 0, 0.02, 0.28), mesh(sph(0.05, 8, 6), Bm(0x7ff0ff), 0.08, 0.02, 0.36));
    const crest = mesh(new THREE.BoxGeometry(0.06, 0.3, 0.6), T(0x3c4558), 0, 0.36, -0.02); helm.add(crest);
    for (const s of [-1, 1]) { const pad = mesh(ico(0.3, 1), T(0x66758e), 0.78 * s, 1.2, 0); pad.scale.y = 0.8; body.add(ink(pad, 0.07)); body.add(mesh(ico(0.26, 1), T(0x7f8fa8), 0.86 * s, 0.5, 0.14), mesh(cyl(0.13, 0.17, 0.5, 6), T(0x66758e), 0.84 * s, 0.85, 0.06)); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; body.add(mesh(sph(0.045, 5, 4), T(0xd3deee), Math.cos(a) * 0.7, 0.5, Math.sin(a) * 0.66)); }
    const belt = mesh(new THREE.TorusGeometry(0.66, 0.06, 5, 14), T(0x3c4558), 0, 0.5, 0); belt.rotation.x = Math.PI / 2; body.add(belt);
    for (const dy of [-0.08, 0.08]) { const c = mesh(new THREE.BoxGeometry(0.3, 0.07, 0.03), Bm(0x7ff0ff), 0, 0.82 + dy, 0.56); c.rotation.z = -Math.sign(dy) * 0.7; body.add(c); }
    feet(g, 0x3c4558, 0xd3deee, 0.36, 0.16, 1.6);
  } else if (kind === 'roller') {
    // Shell roller: a banded steel ball. The shell spins when it rolls; a visor slit with two cyan eyes peeks out at rest.
    const shell = new THREE.Group(); shell.position.y = 0.58; shell.name = 'shell'; g.add(shell);
    shell.add(ink(mesh(ico(0.58, 2), T(0x7f8fa8)), 0.05));
    for (const r of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const b = mesh(new THREE.TorusGeometry(0.585, 0.045, 5, 18), T(0x3c4558)); b.rotation.set(r[0], r[1], 0); shell.add(b); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; shell.add(mesh(sph(0.045, 5, 4), T(0xd3deee), Math.cos(a) * 0.59, Math.sin(a) * 0.59, 0), mesh(sph(0.045, 5, 4), T(0xd3deee), 0, Math.sin(a) * 0.59, Math.cos(a) * 0.59)); }
    for (const sx of [-1, 1]) for (const dy of [-0.07, 0.07]) { const c = mesh(new THREE.BoxGeometry(0.26, 0.06, 0.03), Bm(0x7ff0ff), 0.585 * sx, dy, 0); c.rotation.set(0, Math.PI / 2, -Math.sign(dy) * 0.7 * sx); shell.add(c); }
    bake(shell);
    const face = new THREE.Group(); face.position.set(0, 0.6, 0.5); face.name = 'face'; g.add(face);
    face.add(mesh(new THREE.BoxGeometry(0.5, 0.16, 0.14), Bm(0x10141f)));
    for (const s of [-1, 1]) face.add(mesh(sph(0.055, 8, 6), Bm(0x7ff0ff), 0.12 * s, 0, 0.07));
    feet(g, 0x3c4558, 0xd3deee, 0.24, 0.08, 1.1);
  } else if (kind === 'totem') {
    // Totem thrower: three carved wooden heads stacked, a leaf tuft, and one arm that winds up to lob a pinecone.
    const cols = [0x8e5e36, 0xb0763c, 0x7a4f2e];
    for (let i = 0; i < 3; i++) {
      const y = 0.32 + i * 0.52, seg = mesh(cyl(0.36 - i * 0.03, 0.4 - i * 0.03, 0.5, 8), T(cols[i]), 0, y, 0); body.add(ink(seg, 0.05));
      for (const s of [-1, 1]) { const e = mesh(sph(0.07, 8, 6), Bm(i === 2 ? 0xffe14a : 0x2a1608), 0.14 * s, y + 0.06, 0.33 - i * 0.03); e.scale.set(1.1, i === 1 ? 0.5 : 1, 0.5); body.add(e); }
      const m = mesh(new THREE.BoxGeometry(0.3 - i * 0.04, i === 1 ? 0.12 : 0.06, 0.05), Bm(0x2a1608), 0, y - 0.12, 0.36 - i * 0.03); body.add(m);
      if (i === 1) for (const dx of [-0.08, 0, 0.08]) body.add(mesh(new THREE.BoxGeometry(0.05, 0.07, 0.03), T(0xefe0b0), dx, y - 0.1, 0.39));
      body.add(mesh(new THREE.BoxGeometry(0.74 - i * 0.06, 0.05, 0.74 - i * 0.06), T(0x5e3f24), 0, y + 0.26, 0));
    }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, l = mesh(cone(0.1, 0.42, 4), T(i % 2 ? 0x4f8f3a : 0x66b24a), Math.cos(a) * 0.14, 1.95, Math.sin(a) * 0.14); l.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); l.scale.z = 0.4; body.add(l); }
    const armG = new THREE.Group(); armG.position.set(0.42, 1.0, 0); armG.name = 'arm'; body.add(armG);
    armG.add(mesh(cyl(0.07, 0.09, 0.6, 5), T(0x6b4423), 0, 0.26, 0), mesh(ico(0.14, 1), T(0x6b4423), 0, 0.6, 0));
    const stub = mesh(cyl(0.07, 0.09, 0.5, 5), T(0x6b4423), -0.42, 0.9, 0); stub.rotation.z = 0.9; body.add(stub);
    bake(armG);
  } else if (kind === 'diver') {
    // Divebill: an indigo swoop of a bird with a long orange beak; wings flap about their roots.
    const b = mesh(ico(0.34, 2), T(0x5a4fc0), 0, 0, 0); b.scale.set(0.85, 0.8, 1.35); body.add(ink(b, 0.06));
    const chest = mesh(ico(0.24, 1), T(0xf2e6ff), 0, -0.1, 0.12); chest.scale.set(0.9, 0.7, 1.1); body.add(chest);
    const hd = mesh(ico(0.22, 1), T(0x5a4fc0), 0, 0.14, 0.42); body.add(ink(hd, 0.07));
    const bk = mesh(cone(0.09, 0.5, 5), T(0xff9a2e), 0, 0.06, 0.78); bk.rotation.x = Math.PI / 2; body.add(ink(bk, 0.08));
    for (const s of [-1, 1]) { eye(body, 0.11 * s, 0.22, 0.55, 0.62, 0xd6a21a); brow(body, 0.11 * s, 0.31, 0.58, 0.12, T(0x2f2870), 0.6, s); const t = mesh(cone(0.07, 0.4, 4), T(0x3f358f), 0.09 * s, 0.02, -0.6); t.rotation.x = -Math.PI / 2; t.scale.x = 0.5; body.add(t); }
    const crest = mesh(cone(0.07, 0.3, 4), T(0xff5a8f), 0, 0.4, 0.3); crest.rotation.x = -0.7; body.add(crest);
    const wg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.3, 1.0, 0.05, 0.05, 0, 0, -0.3, 0, 0, -0.3, 1.0, 0.05, 0.05, 0.6, 0, -0.45], 3)); wg.computeVertexNormals();
    const wmat = new THREE.MeshToonMaterial({ color: 0x3f358f, side: THREE.DoubleSide });
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(0.2 * s, 0.08, 0); w.name = s > 0 ? 'wl' : 'wr'; const m = new THREE.Mesh(wg, wmat); m.scale.x = s; w.add(m); g.add(w); }
  } else if (kind === 'burrower') {
    // Grubble: a goggle-eyed mole that travels as a dirt mound and pops up to snap.
    const mound = new THREE.Group(); mound.name = 'mound'; g.add(mound);
    const dirt = mesh(ico(0.6, 1), T(0x7a5a3a), 0, 0.02, 0); dirt.scale.set(1.15, 0.42, 1.15); mound.add(dirt);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; mound.add(mesh(ico(0.1, 0), T(i % 2 ? 0x8e8480 : 0x5e4630), Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5)); }
    bake(mound);
    const rise = new THREE.Group(); rise.name = 'rise'; g.add(rise);
    const bd = mesh(ico(0.4, 2), T(0x6f5a8a), 0, 0.5, 0); bd.scale.set(1, 1.2, 0.95); rise.add(ink(bd, 0.06));
    rise.add(mesh(ico(0.26, 1), T(0xd8c8e8), 0, 0.38, 0.22));
    const nose = mesh(ico(0.12, 1), T(0xff8fa6), 0, 0.62, 0.42); rise.add(nose);
    for (const s of [-1, 1]) { const gog = mesh(cyl(0.12, 0.12, 0.08, 10).rotateX(Math.PI / 2), T(0xc08a3a), 0.15 * s, 0.78, 0.32); rise.add(gog, mesh(sph(0.085, 8, 6), Bm(0xbff4ff), 0.15 * s, 0.78, 0.36), mesh(sph(0.035, 6, 5), Bm(0x10141f), 0.15 * s, 0.78, 0.43)); const cl = mesh(ico(0.14, 0), T(0x5a4670), 0.42 * s, 0.5, 0.2); rise.add(cl); for (const dx of [-0.05, 0, 0.05]) { const c = mesh(cone(0.025, 0.14, 4), T(0xfff6dc), 0.42 * s + dx, 0.44, 0.34); c.rotation.x = Math.PI / 2; rise.add(c); } }
    for (const s of [-1, 1]) { const f = mesh(cone(0.03, 0.09, 4), T(0xfff6dc), 0.05 * s, 0.5, 0.46); f.rotation.x = Math.PI; rise.add(f); }
    rise.add(mesh(new THREE.BoxGeometry(0.42, 0.04, 0.06), T(0x3a2a1a), 0, 0.78, 0.3));
    bake(rise);
  }
  // Collapse the static parts into a few meshes per material (animated parts keep their own node).
  const head = g.userData.head, legs = g.userData.legs || [];
  const named = ['shell', 'face', 'arm', 'wl', 'wr', 'mound', 'rise'].map((n) => g.getObjectByName(n)).filter(Boolean);
  const keep = new Set([...(head ? [head] : []), ...named]);
  if (head) bake(head);
  bake(body, keep);
  bake(g, new Set([body, ...legs, ...named]));
  body.name = 'body'; if (head) head.name = 'head'; legs.forEach((l, i) => { l.name = 'leg' + i; });
  g.userData = {};   // templates carry names only, so clone() stays cheap
  return g;
}

const TPL = {};
export function makeEnemy(kind) {
  const g = (TPL[kind] || (TPL[kind] = build(kind))).clone(true), u = g.userData = {};
  for (const n of ['body', 'head', 'shell', 'face', 'arm', 'wl', 'wr', 'mound', 'rise']) { const o = g.getObjectByName(n); if (o) u[n] = o; }
  const l0 = g.getObjectByName('leg0'); if (l0) u.legs = [l0, g.getObjectByName('leg1')];
  return g;
}
