// Which models and textures a level uses, so only those are downloaded before it opens.
import { lookFor, LOOK_OF, plantFor } from './looks.js';

const CORE = ['cinder', 'cinderwing', 'wick', 'gem1', 'gem2', 'gem5', 'gem10', 'gem25', 'crate'];
const STRUCT = ['blocks', 'planks', 'plates', 'straw'], EXTRA = { mossgate: ['mossblocks', 'brick', 'rooftiles', 'sandstone'], brightforge: ['brick', 'darkblocks', 'slates'], mistral: ['sandstone', 'slates', 'mossblocks', 'crystalface', 'rooftiles'], glimmerdeep: ['darkblocks', 'mossblocks', 'crystalface', 'slates'], duskmarket: ['slates', 'rooftiles', 'brick', 'cloth', 'darkblocks'], keep: ['darkblocks', 'slates', 'brick'] };
const ENT = {
  crate: ['crate'], barrel: ['barrel'], hay: ['hay'], steelcrate: ['steelcrate'], vase: ['vase'], chest: ['chest'], ironchest: ['ironchest'], keg: ['keg'], fuse: [], moth: ['moth'], lantern: ['lantern'], exit: ['portal'], portal: ['portal'], elder: ['elder', 'eldercrystal'],
  vent: ['vent'], gate: ['gatepillar', 'portcullis'], bell: ['bell', 'bellframe'], rope: ['ropepost'], cage: ['cage'], weight: ['gallows', 'anvilweight'], catapult: ['catapultbase', 'keg'], wheel: ['waterwheel'], nest: ['broodpot', 'stroller', 'hopper'], sunstone: ['sunstone'], ring: ['flightring'], wooly: ['wooly'], giver: ['giver'], sign: ['giver'], pen: ['fence'], stall: ['stall', 'part_goods'], rival: ['rival'], roost: ['nest', 'flowers', 'yd_frill', 'yd_crest', 'yd_curl', 'yd_tuft', 'yd_club', 'yd_antlers'], spikes: ['spikes'], thief: ['thief', 'sunstone'], golem: ['golem', 'boulder'],
};
const YD = { frill: 'yd_frill', crest: 'yd_crest', curl: 'yd_curl', tuft: 'yd_tuft', club: 'yd_club', antlers: 'yd_antlers', fan: 'yd_frill', spots: 'yd_crest', stripes: 'yd_club', whiskers: 'yd_tuft' };

export function needs(def, spec, dragonOf) {
  const m = new Set(CORE), t = new Set(), look = lookFor(def.world), key = LOOK_OF[def.world] || 'mossgate', add = (...a) => a.flat().forEach((x) => x && m.add(x));
  t.add('sky_' + key); for (const k of new Set(Object.values(look.tex))) { t.add('g_' + k + '_c'); t.add('g_' + k + '_n'); }
  for (const s of [...STRUCT, ...(EXTRA[def.world] || [])]) { t.add('s_' + s + '_c'); t.add('s_' + s + '_n'); }
  if (def.kind === 'flight') { add('flightring', 'skylantern', 'heavylantern', 'skyisland', ...['tree', 'roundtree', 'rock'].map((k) => plantFor(k, look))); if (def.world === 'brightforge') t.add('g_lava_c'); return { models: [...m], tex: [...t] }; }
  for (const d of spec.decor) { add(plantFor(d.k, look)); if (d.k === 'windmill') add('sails'); if (d.k === 'millhouse') add('waterwheel'); if (d.k === 'obeliskhub') add('crystals'); }
  if (spec.liquid && spec.liquid.kind === 'lava') t.add('g_lava_c');
  const skin = (s) => { if (s === 'mushroom') add('mushroompad'); if (s === 'slate') t.add('s_slates_c').add('s_slates_n'); if (s === 'house') t.add('s_brick_c').add('s_brick_n'); if (s === 'crystal') t.add('s_crystalface_c').add('s_crystalface_n'); if (s === 'roof') t.add('s_rooftiles_c').add('s_rooftiles_n'); if (s === 'books') t.add('s_books_c').add('s_books_n'); if (s === 'brick') t.add('s_brick_c').add('s_brick_n'); if (s === 'dark') t.add('s_darkblocks_c').add('s_darkblocks_n'); if (s === 'moss') t.add('s_mossblocks_c').add('s_mossblocks_n'); if (s === 'sand') t.add('s_sandstone_c').add('s_sandstone_n'); };
  for (const b of spec.boxes) { skin(b.skin); if (b.raft) add('raft'); }
  for (const e of spec.entities) {
    add(ENT[e.t] || []); if (e.t === 'enemy') { add(e.kind); if (e.kind === 'roller') add('rollerball'); if (e.kind === 'burrower') add('mound'); if (e.kind === 'masker') add('w_staff'); } if (e.t === 'plat') skin(e.skin);
    if (e.t === 'spring') add(e.skin === 'mushroom' ? 'mushroompad' : e.skin === 'awning' ? 'awningpad' : 'spring'); if (e.t === 'brazier') add(e.skin === 'crystal' ? 'crystallamp' : e.skin === 'lantern' ? 'marketlantern' : 'brazier'); if (e.t === 'lever') add(e.skin === 'vane' ? 'vane' : e.skin === 'mirror' ? 'mirror' : 'lever'); if (e.t === 'part') add('part_' + (e.look || 'gear'));
    if (e.t === 'barrier') { if (e.by === 'flame') add(({ thicket: 'thicket', dam: 'logdam', door: 'wooddoor' })[e.skin] || 'plankwall'); else if (e.by === 'charge') add(e.skin === 'door' ? 'metaldoor' : 'grate'); else add(e.skin === 'rubble' ? 'rubble' : 'crackedwall'); }
    if (e.t === 'dragon') { const D = dragonOf && dragonOf(e.id); add(YD[D && D.feature] || 'yd_club'); if (e.how === 'cage') add('cage'); if (e.how === 'bramble') add('thicket'); }
    if (e.t === 'boss') { add(e.boss, ({ smith: ['stroller', 'w_hammer'], roc: 'hopper', glowmaw: 'hopper', queen: ['spiked', 'skylantern'], gloam: ['shield', 'w_sword'] })[e.boss]); }
    if (e.t === 'golem') add('stroller', 'hopper');
  }
  if (spec.kind === 'boss') add('lantern', 'elder', 'eldercrystal', 'portal');
  return { models: [...m], tex: [...t] };
}
