"""Every 3D object in SpaceDrake: what it looks like, how big it is, and its mesh / texture budget.
size = (axis, metres): 'h' height, 'w' width (x), 'd' depth (z), 'm' largest dimension.
"""
STYLE = ("Stylized AAA 3D platformer video game asset, Pixar quality render, chunky appealing readable shapes, rich hand-crafted PBR materials with fine surface detail. "
         "Straight front view at eye level, centered, the whole object in frame with margin. Plain solid light grey background, soft even studio lighting, no cast shadow, no text, no watermark. ")
PLANT = "Richly detailed natural surface: many individual leaf clusters, blades, bark ridges and stone facets, painterly colour variation, lush fantasy game foliage, not smooth plastic. "
CHAR = "Neutral symmetrical standing pose, limbs clearly separated from the body. "

C = []
def add(id, size, faces, tex, prompt, kind='prop', **k):
    C.append(dict(id=id, size=size, faces=faces, tex=tex, prompt=prompt, kind=kind, **k))

# ---------------------------------------------------------------- heroes and friends
add('cinder', ('h', 1.22), 30000, 2048, "Cute heroic young dragon standing on four sturdy legs like a lion cub, teal turquoise scaled skin, warm cream-gold segmented belly plates, row of amber spikes along the back, curved cream horns, small ears, big expressive amber eyes, friendly confident smile, no wings, smooth back, long tail ending in a golden spade tip", 'char')
add('cinderwing', ('w', 1.05), 5000, 1024, "Single dragon wing, one left bat wing only, fully spread flat to the right like an open fan, thick teal turquoise arm bone along the top leading edge with a cream claw, four long teal finger bones, glowing orange membrane with fine veins and scalloped lower edge, flat front view, isolated wing without a body", 'prop')
add('elder', ('h', 2.5), 20000, 2048, "Wise old majestic dragon elder sitting upright on its haunches like a noble statue, golden amber scales, cream belly plates, long white beard and flowing white eyebrows, large curved ivory horns, folded orange wings, kind warm eyes, gentle smile, small ornate gold collar", 'char')
add('eldercrystal', ('h', 3.4), 5000, 1024, "Tall cluster of large faceted translucent ice-cyan magic crystals, one huge central spire surrounded by smaller spires growing out of a dark rock base, glowing softly from inside")
_yd = "Adorable chubby baby dragon hatchling standing on four short stubby legs, oversized round head, huge sparkling dark eyes, tiny snout, happy smile. Pure sky blue skin, plain white belly, hot pink wing membranes on tiny open wings, "
add('yd_frill', ('h', 0.95), 9000, 1024, _yd + "a large golden yellow neck frill fan around the head like a frilled lizard, two small golden yellow horns", 'char')
add('yd_crest', ('h', 0.95), 9000, 1024, _yd + "a tall golden yellow sail crest along its back like a dimetrodon, tiny golden yellow horns", 'char')
add('yd_curl', ('h', 0.95), 9000, 1024, _yd + "big curled golden yellow ram horns on the sides of its head", 'char')
add('yd_tuft', ('h', 0.95), 9000, 1024, _yd + "fluffy feathery golden yellow ear tufts and a golden yellow feather tuft on its tail", 'char')
add('yd_club', ('h', 0.95), 9000, 1024, _yd + "a thick tail ending in a big round golden yellow club, two short golden yellow horns", 'char')
add('yd_antlers', ('h', 1.0), 9000, 1024, _yd + "small branching golden yellow deer antlers", 'char')

add('wick', ('w', 0.55), 5000, 512, "Cute tiny firefly fairy insect companion, round glowing golden yellow lantern abdomen, small purple-blue furry body and round head with big friendly eyes, two curled antennae, four translucent pale rounded wings spread open to the sides", 'char')
add('moth', ('w', 0.75), 4000, 512, "Cute fluffy white moth with large glowing cyan and violet patterned wings spread fully open to the sides, feathery antennae, round fuzzy body, seen from the front", 'char')
add('giver', ('h', 1.35), 9000, 1024, "Cute round fuzzy forest villager creature like a hedgehog and a teddy bear, orange-tan fur, cream belly, big friendly eyes, small button nose, wearing a green leaf cap with a stem, short arms and stubby feet", 'char')
add('wooly', ('h', 0.9), 7000, 1024, "Cute fluffy cartoon farm sheep, four-legged animal standing on all four short black legs, long horizontal round body covered in curly white wool, dark face looking at the viewer, floppy ears, both big friendly eyes wide open, small tail", 'char')
add('rival', ('w', 1.5), 7000, 1024, "Cheeky cartoon swift bird in flight with long blue wings spread fully open to the sides, cream belly, small orange beak, confident smirk, wearing a flowing red scarf, seen from the front", 'char')

# ---------------------------------------------------------------- monsters
add('stroller', ('h', 1.15), 9000, 1024, "Grumpy round little orange imp monster, big belly in pale peach, angry thick brows, underbite mouth with two small fangs, two small cream horns, tiny row of brown spikes on its head, short stubby arms held out to the sides, short legs with big brown clawed feet", 'enemy')
add('shield', ('h', 1.35), 11000, 1024, "Small round monster soldier wearing blue-grey steel plate armour, domed steel helmet with nose guard and magenta feather plume, angry purple eyes peeking out, holding a big round riveted steel shield with a glowing cyan gem in its centre in front of its body, short armoured legs", 'enemy')
add('spiked', ('h', 1.25), 10000, 1024, "Round wooden forest monster with a body of rough brown tree bark, wearing a pale carved wooden tribal mask with slanted dark eye holes glowing amber and a jagged carved mouth, back covered with long pale thorns, a few green leaves, short branch arms held out, stubby root feet", 'enemy')
add('hopper', ('h', 0.95), 9000, 1024, "Chubby green cartoon frog monster sitting, bright green warty skin with darker spots, huge bulging golden eyes with heavy lids, very wide mouth, pink throat pouch, big folded hind legs with webbed feet", 'enemy')
add('spitter', ('h', 1.5), 10000, 1024, "Carnivorous plant monster, magenta bulbous flower head with an open round trumpet mouth ringed by small white teeth, angry little eyes on top, collar of orange and yellow petals, thick curved green stalk neck, ring of broad green leaves at the base on the ground", 'enemy')
add('thief', ('h', 1.15), 10000, 1024, "Sneaky small raccoon-like thief creature with blue-grey fur, purple hood pulled over its head, black eye mask, glowing yellow eyes, sly grin, striped bushy tail, carrying a stuffed tan loot sack on its back with gold coins peeking out, thin arms, standing on two feet", 'enemy')
add('brute', ('h', 2.25), 14000, 1024, "Hulking ogre monster with brown leathery skin, enormous shoulders and huge fists hanging at its sides, small sunken head with two curved horns, big lower tusks, angry red eyes, grey boulder shoulder pads, belt made of bones, ragged red loincloth, thick short legs", 'enemy')
add('masker', ('h', 1.45), 10000, 1024, "Mysterious small bandit wearing a brown hooded cloak, face hidden behind a pale carved wooden mask with narrow glowing yellow eye slits, holding a wooden stick with a glowing orange paper lantern in one hand, leather boots", 'enemy')
add('knight', ('h', 2.35), 14000, 1024, "Enchanted empty suit of medieval castle armour come alive, rounded chunky cartoon proportions, polished blue-grey steel plates with brass trim, tall bucket great helm with a dark cross-shaped visor slit glowing cyan and two curled ram horns, small round shoulder plates, chainmail skirt under a torn navy tabard with a glowing cyan double chevron, big gauntlets, arms hanging at the sides", 'enemy')
add('roller', ('h', 1.2), 9000, 1024, "Round armoured pill-bug robot creature, spherical riveted blue-grey steel shell with dark bands, small dark visor opening at the front with two glowing cyan eyes, two short stubby steel feet", 'enemy')
add('rollerball', ('m', 1.2), 5000, 1024, "Perfect sphere made of riveted blue-grey steel armour plates with dark steel bands, glowing cyan double chevron marks on both sides, scratched metal ball")
add('totem', ('h', 2.1), 11000, 1024, "Living wooden totem pole monster of three stacked carved wooden heads with different angry faces, painted accents, top head with glowing yellow eyes, crown of green palm leaves on top, two wooden branch arms sticking out to the sides", 'enemy')
add('diver', ('w', 1.9), 8000, 1024, "Fierce cartoon dive-bomber bird with indigo purple feathers, long sharp orange beak, angry golden eyes, pink crest feathers, white chest, wings spread fully open to the sides, seen from the front, flying", 'enemy')
add('burrower', ('h', 1.15), 9000, 1024, "Cute grumpy purple mole monster standing upright, round brass goggles with pale blue glass, big pink nose, two buck teeth, lavender belly, huge digging claws held up at its sides", 'enemy')
add('mound', ('w', 1.4), 2500, 512, "Small round mound of freshly dug brown dirt with pebbles, clods and a few grass blades, low dome shape")

# ---------------------------------------------------------------- bosses
add('golem', ('h', 6.0), 34000, 2048, "Giant ancient stone golem boss made of grey mossy boulders, small head with heavy stone brow and glowing amber eyes, glowing amber rune core in the middle of its chest, huge boulder fists hanging at its sides, green moss, ferns and hanging vines growing on its shoulders and head, thick short stone legs", 'boss')
add('smith', ('h', 6.8), 34000, 2048, "Giant blacksmith golem boss made of dark iron plates, round furnace belly with glowing orange fire behind an iron grate, horned iron helmet with glowing yellow visor slit, spiked pauldrons, smokestack chimney on its back, holding a massive war hammer in one hand, other hand a big iron fist, thick iron legs", 'boss')
add('roc', ('w', 9.0), 30000, 2048, "Gigantic majestic storm eagle boss, white and royal blue feathers, fierce golden eyes, large curved orange beak, tall crest of blue feathers, glowing yellow lightning gem on its chest, huge wings spread fully open to the sides, big talons, seen from the front", 'boss')
add('glowmaw', ('h', 6.4), 32000, 2048, "Giant deep-sea anglerfish monster boss sitting on land, round teal blue body with glowing cyan spots, enormous open mouth full of big crooked white teeth, small mean orange eyes, curved stalk on its forehead ending in a glowing cyan lure orb, side fins like arms, dorsal spikes", 'boss')
add('queen', ('h', 6.6), 30000, 2048, "Elegant sinister lantern queen boss, tall porcelain doll sorceress in a huge flowing purple bell-shaped gown with gold trim, pale lavender face, glowing violet eyes, long dark purple hair, golden crown carrying six glowing paper lanterns, glowing magenta gem on her chest, arms held out to the sides with wide sleeves", 'boss')
add('gloam', ('h', 7.2), 36000, 2048, "Towering dark warlord boss in jagged black and gunmetal plate armour, horned full helm with glowing red eye slit, huge spiked pauldrons, glowing red gem core in the chest plate, tattered dark crimson cape, holding a giant sword with a glowing red edge pointing down in one hand, heavy armoured boots", 'boss')

# ---------------------------------------------------------------- treasure and pickups
add('sunstone', ('h', 1.2), 4000, 1024, "Magical glowing golden sun crystal egg, amber faceted gemstone held in an ornate gold filigree frame with small sun rays, glowing from inside")
add('gem1', ('h', 0.72), 1200, 512, "Single small teardrop cut ruby red gemstone standing upright, crisp large facets, polished crystal")
add('gem2', ('h', 0.72), 1200, 512, "Single emerald green gemstone standing upright, hexagonal prism cut with pointed ends, crisp large facets, polished crystal")
add('gem5', ('h', 0.76), 1400, 512, "Single sapphire blue brilliant cut diamond-shaped gemstone standing on its point, crisp large facets, polished crystal")
add('gem10', ('h', 0.8), 1400, 512, "Single golden topaz gemstone standing upright, octagonal cut with stepped facets, crisp large facets, polished crystal")
add('gem25', ('h', 0.9), 1800, 512, "Single royal purple amethyst gemstone standing upright, star shaped cut with many crisp large facets, polished crystal")
add('crate', ('h', 1.0), 3500, 1024, "Closed sturdy wooden supply crate with a flat plank lid nailed shut on top, solid cube shaped, warm brown planks, dark brown wooden corner posts and wooden corner blocks with wooden pegs, thick rope tied around the middle, painted orange flame symbol on the front face, made entirely of wood and rope")
add('barrel', ('h', 1.05), 3500, 1024, "Fat wooden barrel standing upright, warm brown staves, two thick braided rope hoops, painted orange flame symbol on the front, made entirely of wood and rope")
add('hay', ('w', 1.15), 3000, 1024, "Round golden straw hay bale lying on its side bound with two brown ropes, loose straw sticking out")
add('keg', ('h', 0.95), 3000, 1024, "Small red painted wooden gunpowder keg standing upright with rope hoops, yellow burst symbol painted on the front, short rope fuse sticking out of the top")
add('vase', ('h', 1.15), 3500, 1024, "Decorative glazed clay pot vase with two loop handles, round belly, narrow neck, flared lip, cobalt blue glaze with golden zigzag pattern bands")
add('chest', ('w', 1.25), 6000, 1024, "Closed treasure chest with a domed lid, rich brown wood planks, dark iron straps, gold corner caps, big gold lock plate on the front")
add('steelcrate', ('h', 1.02), 3500, 1024, "Heavy riveted blue-grey steel crate, cube shaped, thick dark corner guards, bolts, glowing cyan double chevron symbol on the front face, scratched metal")
add('ironchest', ('w', 1.28), 5000, 1024, "Closed heavy iron strongbox chest with a domed riveted steel lid, dark steel bands, big golden padlock on the front, glowing cyan double chevron symbol, blue-grey metal")
add('part_gear', ('m', 0.75), 2500, 512, "Shiny brass clockwork gear wheel standing upright facing the viewer, thick teeth, round hole in the middle, engraved details")
add('part_toy', ('m', 0.65), 2000, 512, "Shiny toy ball, pink with white and turquoise stripes and a yellow star")
add('part_goods', ('h', 0.8), 3000, 512, "Stuffed tan burlap sack of market goods tied with rope, a few apples and rolls of cloth peeking out of the top")

# ---------------------------------------------------------------- machines, triggers and doors
add('lantern', ('h', 2.75), 6000, 1024, "Ornate fantasy street lantern checkpoint post, carved stone foot, dark wrought iron pole with gold bands and curled brackets, hexagonal glass lantern with a small pointed roof and gold finial at the top")
add('portal', ('w', 7.4), 14000, 2048, "Grand fantasy stone portal gateway, a circular ring of carved stone and gold trim standing upright between two carved stone pillars on a round stepped stone dais, glowing rune carvings, empty open hole in the middle of the ring", res=1024)
add('vent', ('w', 2.3), 3500, 1024, "Round low stone air vent platform on the ground, carved blue-grey stone rim with swirl wind carvings, circular iron grate on top, flat and wide disc shape")
add('spring', ('h', 1.15), 4000, 1024, "Bouncy jump pad, thick shiny coiled steel spring on a round carved stone base, round pink cushion pad on top with gold rim and a white up arrow")
add('mushroompad', ('w', 2.1), 4000, 1024, "Bouncy magic mushroom, wide plump violet cap with softly glowing turquoise spots, frilly lilac gills under the cap, short thick pale stem with a ruffled skirt ring, tiny moss tuft at the foot, no face, no eyes")
add('awningpad', ('w', 2.3), 4000, 1024, "Bouncy market awning trampoline, square red and cream striped cloth stretched on four short wooden poles with scalloped hanging edges")
add('brazier', ('h', 1.75), 5000, 1024, "Ancient stone and bronze fire brazier, carved stone pedestal, wide bronze bowl on top filled with dark coal lumps, three small golden spikes on the rim, unlit")
add('crystallamp', ('h', 2.1), 4000, 1024, "Cluster of tall pale blue crystals growing out of a dark purple rock base, faceted, translucent")
add('marketlantern', ('h', 2.5), 4500, 1024, "Round orange paper market lantern with gold caps and red tassel hanging from a wooden pole with a curved arm and a stone foot")
add('gatepillar', ('h', 4.4), 4500, 1024, "Carved stone gate pillar, round column on a square base, square capital with a golden orb on top, weathered purple-grey stone with ornamental bands")
add('portcullis', ('h', 3.4), 5000, 1024, "Heavy dark iron portcullis gate, grid of thick vertical and horizontal bars with sharp spikes at the bottom, round golden emblem in the middle, flat, front view")
add('crackedwall', ('w', 4.0), 6000, 1024, "Section of old stone block wall, rectangular, with a big jagged crack running down the middle glowing hot orange inside, broken top edge, loose stones at the foot")
add('rubble', ('w', 4.0), 5000, 1024, "Pile of large broken grey-brown boulders and stone blocks forming a barricade, wide and tall heap")
add('plankwall', ('w', 3.0), 5000, 1024, "Wooden plank barricade wall section, upright warm brown boards with pointed tops, dark wooden cross braces, rope lashings, painted orange flame symbol in the middle")
add('thicket', ('w', 3.2), 8000, 1024, "Dense tangled bramble thicket barrier, thick twisted brown thorny vines with long pale thorns and a few dark green leaves, wide wall shape")
add('logdam', ('w', 3.4), 5000, 1024, "Barricade of thick stacked horizontal logs with pale sawn ends, tied together with rope between upright wooden stakes, wall shape")
add('wooddoor', ('w', 3.0), 5000, 1024, "Heavy medieval wooden door in a wooden frame, vertical brown planks, dark cross braces, rope handle, painted orange flame symbol in the middle, no metal")
add('grate', ('w', 3.0), 5000, 1024, "Heavy blue-grey steel bar gate section in a thick riveted dark steel frame, square plate in the middle with a glowing cyan double chevron symbol")
add('metaldoor', ('w', 3.0), 5000, 1024, "Heavy riveted blue-grey steel blast door in a dark steel frame, thick horizontal reinforcement bands, glowing cyan double chevron symbol in the middle")
add('ropepost', ('h', 1.55), 3000, 1024, "Thick wooden mooring post with several coils of pale rope wrapped and knotted around it, painted orange flame symbol on the post")
add('lever', ('h', 1.9), 4000, 1024, "Big mechanical floor lever, riveted blue-grey steel base plate and housing with glowing cyan double chevron, thick steel arm standing straight up with a glowing cyan ball handle on top")
add('vane', ('h', 3.2), 4500, 1024, "Large steel weather vane arrow on a tall pole, blue-grey riveted steel arrow with tail fin on top, heavy riveted steel base with glowing cyan chevron")
add('mirror', ('h', 2.7), 4000, 1024, "Large square polished mirror in a riveted steel frame mounted on a steel pole with a heavy riveted steel base")
add('bellframe', ('h', 2.8), 3500, 1024, "Empty bell frame, two riveted dark steel posts with feet joined by a thick steel beam on top, open in the middle, no bell")
add('bell', ('h', 1.15), 3000, 1024, "Large blue-grey steel bell with a golden rim band, engraved patterns, glowing cyan double chevron symbol, hanging loop on top")
add('cage', ('h', 2.5), 6000, 1024, "Round steel bird cage prison with thick vertical blue-grey bars, riveted dark steel base ring and domed riveted roof with a ring on top, empty inside")
add('anvilweight', ('w', 1.6), 3000, 1024, "Huge heavy blue-grey steel blacksmith anvil with a ring on top, rivets, scratched metal")
add('gallows', ('h', 6.2), 3500, 1024, "Tall wooden crane post, one thick vertical wooden pole with a long horizontal beam at the top and a diagonal brace, rope wrapped at the joint, L shape")
add('stall', ('w', 2.7), 9000, 1024, "Charming fantasy market stall, wooden plank counter with crates and small jars, pink and cream striped cloth awning on four wooden poles")
add('fence', ('w', 1.7), 2200, 512, "Short rustic wooden fence section, two upright round posts and two horizontal rails, warm brown wood tied with rope")
add('catapultbase', ('w', 4.8), 9000, 1024, "Medieval wooden siege catapult base frame without the throwing arm, heavy timber beams, iron axle, four iron-rimmed wooden wheels, side view")
add('broodpot', ('h', 1.45), 4500, 1024, "Round riveted cauldron pot of dark blue-grey iron with glowing magenta vents on the sides, lid with a crack glowing magenta, cyan chevron stamps")
add('nest', ('w', 9.0), 9000, 2048, "Huge round cosy bird nest woven from thick brown twigs and sticks, filled with golden straw and colourful soft cushions, low and wide bowl shape")
add('waterwheel', ('m', 10.0), 8000, 1024, "Large round wooden mill waterwheel, dark timber double rim, eight thick spokes, central hub, paddles around the edge, front view showing the full circle")
add('spikes', ('w', 1.6), 3000, 512, "Square floor trap plate, dark metal base tile with rows of sharp steel spikes sticking up with glowing orange hot tips")
add('flightring', ('m', 8.6), 6000, 1024, "Large ornate magic hoop ring standing upright facing the viewer, gold and turquoise enamel, small wings and gems around the rim, empty open hole in the middle, thin torus shape")
add('skylantern', ('h', 3.4), 5000, 1024, "Ribbed round orange paper sky lantern with gold caps at top and bottom and a long red tassel, glowing warm from inside")
add('heavylantern', ('m', 3.4), 6000, 1024, "Spherical iron-bound floating mine lantern, riveted dark steel bands with short spikes, glowing orange slits")
add('skyisland', ('h', 6.6), 9000, 1024, "Small floating sky island, grassy green top with one little pine tree and flowers, jagged grey rock underside tapering to a point with hanging roots")
add('raft', ('w', 5.0), 7000, 1024, "Rustic wooden raft, plank deck on thick logs, four corner posts with rope rails, small hanging lantern at the bow")

# ---------------------------------------------------------------- nature
add('pine', ('h', 5.4), 7000, 1024, "Stylized fantasy pine tree, dense layered drooping branches covered in many fine green needle clusters, lighter tips, rugged brown bark trunk with roots", 'plant')
add('oak', ('h', 4.3), 8000, 1024, "Stylized fantasy oak tree, big round fluffy clustered green leaf crown, thick twisted brown trunk with roots", 'plant')
add('blossom', ('h', 4.5), 8000, 1024, "Stylized fantasy cherry blossom tree, fluffy clustered pastel pink and white flower crown, elegant curved pale trunk", 'plant')
add('charred', ('h', 4.6), 6000, 1024, "Stylized burnt volcanic tree, twisted black charred trunk and bare branches with glowing orange ember cracks, a few dark red leaves", 'plant')
add('gnarled', ('h', 4.8), 6000, 1024, "Stylized spooky dead tree, twisted dark purple-grey trunk and clawing bare branches with thorns, hanging moss", 'plant')
add('glowtree', ('h', 4.8), 8000, 1024, "Stylized magical cave tree, twisted indigo trunk with a glowing teal and cyan bioluminescent hanging leaf crown", 'plant')
add('boulder', ('w', 1.9), 2500, 1024, "Stylized mossy grey boulder cluster, a few chunky angular rocks together with green moss on top", 'plant')
add('lavarock', ('w', 1.9), 2500, 1024, "Stylized dark volcanic basalt rock cluster with glowing orange lava cracks, chunky angular rocks", 'plant')
add('paleRock', ('w', 1.9), 2500, 1024, "Stylized pale blue-white limestone rock cluster, chunky angular rocks with small tufts of grass", 'plant')
add('mushroom', ('h', 1.15), 2500, 512, "Stylized glowing fantasy mushroom cluster, one tall and two small, pink caps with white spots, cream stems", 'plant')
add('flowers', ('h', 0.6), 1500, 512, "Small cluster of stylized wild flowers with green leaves, pink, yellow and white blossoms", 'plant')
add('fern', ('w', 1.1), 2000, 512, "Stylized lush green fern bush with broad arching fronds, low and round", 'plant')
add('crystals', ('h', 1.7), 2500, 1024, "Cluster of three sharp faceted glowing magic crystals growing out of the ground, pale cyan and lilac", 'plant')
add('embercrystals', ('h', 1.7), 2500, 1024, "Cluster of three sharp faceted glowing fire crystals growing out of dark rock, orange and yellow", 'plant')
add('pillar', ('h', 3.3), 4000, 1024, "Ancient fluted stone column with a square base and carved square capital, weathered pale stone with cracks and a little moss", 'plant')
add('ruin', ('w', 2.6), 5000, 1024, "Broken ancient stone column stump with a jagged top on a square base and a fallen column drum beside it, moss and rubble", 'plant')
add('archgate', ('w', 12.6), 9000, 2048, "Grand ancient dark stone arch gate, two thick pillars joined by a semicircular arch of wedge stones with a carved keystone, open passage in the middle", 'plant')
add('lamppost', ('h', 2.6), 3500, 512, "Small charming fantasy lamp post, dark wood curved pole on a stone foot, round warm glowing glass globe lamp hanging from a brass hook", 'plant')

# ---------------------------------------------------------------- landmarks
add('windmill', ('h', 12.6), 18000, 2048, "Charming fantasy windmill tower house without sails, round white plaster and stone tower with timber beams, conical red shingle roof, wooden balcony, round-top wooden door, small windows with green shutters and flower boxes, ivy", 'land')
add('sails', ('m', 15.0), 6000, 1024, "Four-bladed wooden windmill sail wheel, cross shape, timber lattice frames with cream canvas cloth, round hub in the centre, front view, flat", 'land')
add('anvilhall', ('h', 13.0), 18000, 2048, "Fantasy dwarven forge monument, a gigantic dark iron anvil on a stepped stone plinth, a tall brick chimney tower at the back left, glowing orange molten metal channels and a giant hammer leaning against it", 'land')
add('windtower', ('h', 16.5), 16000, 2048, "Tall slender white marble wind temple tower with blue tile dome roof, open arched belvedere at the top with columns, spiral carvings, golden trim, floating cloud base", 'land')
add('obelisk', ('h', 12.0), 12000, 2048, "Giant magical crystal obelisk monument, dark indigo carved stone pedestal with glowing cyan runes and a tall faceted crystal spire growing out of it, ring of smaller crystals around", 'land')
add('clocktower', ('h', 22.0), 20000, 2048, "Tall fantasy night town clock tower, dark timber and purple-grey stone, large glowing round warm yellow clock face on the front, steep slate roof with small turrets, lit windows, lanterns", 'land')
add('millhouse', ('h', 11.0), 18000, 2048, "Charming fantasy watermill house, stone ground floor and timber-framed cream plaster upper floor, steep orange shingle roof, stone chimney, wooden door, flower boxes", 'land')
add('mine', ('h', 5.6), 12000, 2048, "Fantasy mine entrance built into a mossy rock hill, thick timber frame opening, dark tunnel, hanging lantern, rails with a mine cart, wooden sign post without text", 'land')
add('gravitywell', ('h', 9.0), 14000, 2048, "Dark fortress spire monument, jagged black stone tower with glowing crimson windows and spiked battlements, iron banners in dark red, thorny base", 'land')

IDS = [c['id'] for c in C]
BY = {c['id']: c for c in C}
if __name__ == '__main__':
    from collections import Counter
    print(len(C), Counter(c['kind'] for c in C), 'dupes', [k for k, v in Counter(IDS).items() if v > 1], 'faces', sum(c['faces'] for c in C))
