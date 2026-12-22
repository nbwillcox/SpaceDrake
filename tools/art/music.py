"""Orchestral score with MiniMax Music 3 (local). python music.py gen|post [names...]
gen makes two takes per tune; post scores them, picks one, finds a beat-matched loop, levels it and writes assets/music/<name>.m4a"""
import json, os, shutil, sys, time
import numpy as np
from comfy import *
MD = os.path.join(ROOT, 'music'); os.makedirs(MD, exist_ok=True)
AS = os.path.join(os.path.dirname(ROOT), 'assets')

COMMON = ("Vocal Details: None. Purely instrumental video game soundtrack, no vocals, no singing, no lyrics, no spoken words. "
          "Production: modern AAA animated adventure film and game score, real orchestral players, wide warm hall, clear melody in front, polished mix, steady tempo throughout so that it can loop, no long fade out.")
# name: (seconds, bpm, key, mood, arrangement)
M = {
    'title': (150, 96, 'D major', "Sweeping, hopeful and magical main theme of a little dragon's big adventure. Begins tender, grows into a heroic full orchestra statement.", "Intro: solo celesta and harp over soft strings. Main theme: noble French horns carry a memorable singable melody, answered by flutes. Middle: playful pizzicato and glockenspiel variation. Climax: full orchestra, timpani, soaring violins, cymbal swells."),
    'hub': (150, 104, 'G major', "Sunny, welcoming home village in a green meadow. Relaxed, playful, warm.", "Lead: wooden flute and clarinet trade a bouncy folk melody. Bed: strummed mandolin, acoustic guitar, pizzicato strings, soft hand percussion, tambourine. Middle section with accordion and fiddle, light glockenspiel sparkles."),
    'hub_forge': (140, 108, 'D minor', "Sturdy, proud dwarven forge town at sunset. Warm and strong, slightly comic.", "Lead: low brass and bassoon march melody, muted trombones. Percussion: rhythmic anvil hits, big drums, stomps, shakers. Bed: cellos, hurdy-gurdy drone. Middle: solo oboe over soft embers of strings."),
    'hub_sky': (140, 100, 'F major lydian', "Airy, weightless village above the clouds. Serene wonder and gentle breeze.", "Lead: solo violin and pan flute over shimmering harp arpeggios. Bed: airy high strings, wind chimes, soft choir-like pads without words, celesta. Middle: graceful waltz-like lift with French horn."),
    'hub_deep': (140, 84, 'E minor', "Mysterious glowing crystal cavern lake. Calm, dreamy, curious, a little magical.", "Lead: kalimba and glass marimba melody with long echoes, alto flute answers. Bed: deep warm synth pad, bowed vibraphone, water-drop percussion, soft low strings. Middle: harp glissandi and celesta."),
    'hub_night': (140, 112, 'C minor', "Cosy moonlit lantern market. Sly, jazzy, charming and nocturnal.", "Lead: clarinet and muted trumpet swing a cheeky tune. Bed: walking upright bass, brushed drums, pizzicato strings, accordion chords, vibraphone. Middle: gypsy violin solo with finger snaps."),
    'meadow': (160, 126, 'G major', "Bright, adventurous running-through-the-meadow level music. Joyful, energetic, optimistic.", "Lead: flutes, piccolo and fiddle play a catchy bouncing melody, French horns take over heroically. Rhythm: acoustic guitar, bodhran, light drum kit, tambourine, pizzicato basses. Middle: quieter clarinet variation, then full strings."),
    'mist': (150, 96, 'A dorian', "Ancient standing stones in morning mist. Mystical, Celtic, curious, slightly mysterious.", "Lead: low whistle and uilleann pipes, answering solo violin. Bed: harp ostinato, drone, soft frame drum, warm strings. Middle: glassy bells and airy flute."),
    'mill': (150, 120, 'C major', "Whimsical clockwork water mill. Mechanical, ticking, cheerful, inventive.", "Rhythm: ticking woodblocks, ratchets, pizzicato strings like turning cogs. Lead: bassoon and clarinet comic melody, xylophone and toy piano answers. Middle: music box solo, then brass joins the machine."),
    'quarry': (150, 116, 'E minor', "Rugged stone quarry and old mine. Determined, earthy, heroic with a bit of danger.", "Lead: French horns and cellos strong melody. Rhythm: pickaxe-like metal hits, low toms, hand claps, driving strings ostinato, acoustic guitar. Middle: suspenseful low woodwinds, then triumphant brass."),
    'forge': (160, 132, 'D minor', "Volcanic lava works level. Hot, driving, powerful, adventurous.", "Rhythm: big taiko drums, anvil strikes, fast string ostinato, low brass stabs. Lead: trombones and horns bold theme, then electric-tinged strings. Middle: tense bassoon and pizzicato over bubbling percussion, builds back to full orchestra."),
    'gale': (160, 130, 'B flat major', "Racing through the wind between floating islands. Exhilarating, free, bright.", "Lead: soaring violins and piccolo trumpet over rushing harp and flute runs. Rhythm: light fast drums, shakers, bouncing strings. Middle: open airy section with solo flute and wind chimes, then grand key-lift reprise."),
    'crystal': (150, 98, 'F sharp minor', "Exploring luminous crystal caves. Hypnotic, sparkling, mysterious but friendly.", "Lead: glass marimba, celesta and vibraphone interlocking patterns, cello melody. Bed: deep soft bass, gentle electronic pulse, airy pads, bowed cymbals. Middle: harp and alto flute duet."),
    'night': (150, 124, 'G minor', "Rooftop chase through a night market. Sneaky, swinging, playful spy caper.", "Rhythm: brushed swing drums, upright bass, finger snaps, pizzicato strings. Lead: clarinet, muted trumpet and accordion trade sly melody, brass stabs. Middle: vibraphone solo, tiptoe woodwinds."),
    'keep': (160, 112, 'C minor', "Storming the dark fortress. Ominous, epic, determined, gothic.", "Lead: low brass and full strings menacing march, pipe organ accents, tolling bells. Rhythm: war drums, snare march, staccato celli. Middle: lonely solo cello with harp, hope returns in the French horns, then full gothic climax."),
    'boss': (150, 148, 'D minor', "Intense epic boss battle. Urgent, thrilling, heroic versus huge monster.", "Rhythm: relentless taiko and drum kit, fast string ostinato, cymbal crashes. Lead: aggressive low brass riff, trumpets fanfare the hero theme, swirling woodwind runs. Middle: half-time ominous break with tolling bell, then faster return."),
    'flight': (150, 138, 'A major', "Joyful high-speed dragon flight over the realms. Soaring, free, triumphant.", "Lead: big singing violins and French horns melody, trumpets answer. Rhythm: galloping drums, shimmering cymbals, driving strings and acoustic guitar. Middle: floating flute and harp glide, then full orchestral lift."),
    'victory': (130, 112, 'D major', "Celebration, the realm is saved. Warm, proud, joyful festival.", "Fanfare of trumpets and horns, timpani, then a dancing folk celebration with fiddle, flute, tambourine, clapping and bells, ending phrase in broad full orchestra."),
}


def gen(names, takes=1):
    for k in range(takes):                                       # one take of everything first, then the alternatives
        for n in names:
            sec, bpm, key, mood, arr = M[n]
            dst = os.path.join(MD, f'{n}_{k}.flac')
            if os.path.exists(dst): continue
            t = time.time(); g = G(); cap = f"Global Metadata: Orchestral adventure game soundtrack, full-length piece of about {round(sec / 30) / 2} minutes. {bpm} BPM, {key}. {mood}\n\n{COMMON}\n\nArrangement: {arr}"
            # a song-shaped plan: with bare [Instrumental] sections the model stops after about 65 s
            lyr = "\n\n".join(f"[{q}]\n[Instrumental]" for q in "Intro,Verse,Pre-Chorus,Chorus,Verse,Pre-Chorus,Chorus,Bridge,Solo,Chorus,Outro".split(","))
            m = g.n('UNETLoader', unet_name='minimax_music3_dit_fp16.safetensors', weight_dtype='default'); c = g.n('CLIPLoader', clip_name='minimax_music3_text_encoder_pruned_int8_convrot.safetensors', type='minimax', device='default'); v = g.n('VAELoader', vae_name='minimax_music3_dav.safetensors')
            e = g.n('MiniMaxMusic3TextEncode', clip=c[0], caption=cap, lyrics=lyr, seed=500 + k * 37, max_duration=float(sec) + 15, cfg_scale=1.7, top_k=50); z = g.n('ConditioningZeroOut', conditioning=e[0]); l = g.n('EmptyMiniMaxMusic3LatentAudio', seconds=e[1], batch_size=1)
            s = g.n('KSampler', model=m[0], seed=900 + k * 11, steps=30, cfg=1.7, sampler_name='euler', scheduler='simple', positive=e[0], negative=z[0], latent_image=l[0], denoise=1.0)
            g.n('SaveAudio', audio=g.n('VAEDecodeAudioTiled', samples=s[0], vae=v[0], tile_size=1536, overlap=64)[0], filename_prefix='tmp/mus_' + n)
            try: shutil.move(run(g)[0], dst); print('music', n, k, round(time.time() - t, 1), flush=True)
            except Exception as ex: print('FAIL music', n, k, str(ex)[:600], flush=True)
    print('DONE music', flush=True)


def read(fn):
    import av
    c = av.open(fn); st = c.streams.audio[0]; rs = av.AudioResampler(format='fltp', layout='stereo', rate=44100); out = []
    for f in c.decode(st): out += [r.to_ndarray() for r in rs.resample(f)]
    out += [r.to_ndarray() for r in rs.resample(None)]; return np.concatenate(out, 1)


def feats(x, sr=44100):
    """chroma-ish log spectrum frames and onset envelope at 43 fps"""
    m = x.mean(0); n = 2048; hop = 1024; w = np.hanning(n); fr = np.lib.stride_tricks.sliding_window_view(m, n)[::hop] * w; S = np.abs(np.fft.rfft(fr, axis=1)); f = np.fft.rfftfreq(n, 1 / sr)
    B = np.zeros((len(S), 48)); ok = (f > 80) & (f < 5000); b = np.floor(np.log2(f[ok] / 80) * 8).astype(int).clip(0, 47); L = np.log1p(S[:, ok] * 20)
    for i in range(48):
        if (b == i).any(): B[:, i] = L[:, b == i].mean(1)
    on = np.maximum(np.diff(B, axis=0, prepend=B[:1]), 0).sum(1); return B, on, sr / hop


def loop_points(x):
    B, on, fps = feats(x); N = len(B); B = (B - B.mean(0)) / (B.std(0) + 1e-6); w = int(4 * fps); best = (-9, 0, 0)
    for a in range(int(4 * fps), int(min(26 * fps, N * 0.25)), 4):
        A = B[a:a + w]
        for e in range(int(N * 0.62), N - w - int(2.5 * fps), 4):
            c = (A * B[e:e + w]).mean()
            if c > best[0]: best = (c, a, e)
    _, a, e = best                                      # refine to one frame, then to the sample
    c = max(((B[a:a + w] * B[e + d:e + d + w]).mean(), d) for d in range(-6, 7)); e += c[1]; sr = 44100; m = x.mean(0); sa, se = int(a / fps * sr), int(e / fps * sr); n = sr
    seg = m[sa:sa + n]; r = 1600; cc = [float(seg @ m[se + d:se + d + n]) for d in range(-r, r, 4)]; se += -r + 4 * int(np.argmax(cc)); return sa / sr, se / sr, float(best[0])


def post(names):
    import av
    from process import manifest
    os.makedirs(os.path.join(AS, 'music'), exist_ok=True); rep = {}
    fn = os.path.join(AS, 'music.json'); J = json.load(open(fn)) if os.path.exists(fn) else {}
    for n in names:
        cand = []
        for k in range(4):
            p = os.path.join(MD, f'{n}_{k}.flac')
            if not os.path.exists(p): continue
            x = read(p); rms = np.sqrt((x ** 2).mean()); q = np.sqrt((x[:, :x.shape[1] // 4410 * 4410].mean(0).reshape(-1, 4410) ** 2).mean(1)); gaps = float((q < rms * 0.08).mean()); clipn = float((np.abs(x) > 0.995).mean()); a, e, c = loop_points(x)
            lv = 20 * np.log10(q / rms + 1e-6); live = np.nonzero(lv > -26)[0]; tail = live[-1] / 10 + 0.1; inner = float((lv[live[0]:live[-1]] < -26).mean())   # where the music really ends
            hole = (lv[int(a * 10):int(e * 10)] < -26).mean() if e > a else 1
            if c < 0.62 or e - a < 60 or hole > 0.03 or e > tail: a, e, c = 1.2, min(tail + 0.9, x.shape[1] / 44100 - 0.05), 0.6   # play to the end, then start again
            gaps = inner; cand.append((c - gaps * 3 - clipn * 40 + min(1, (e - a) / 90) * 0.35, k, x, a, e, c, gaps))
            print(n, k, 'len %.0f loop %.1f-%.1f match %.2f silence %.1f%% clip %.3f%%' % (x.shape[1] / 44100, a, e, c, gaps * 100, clipn * 100), flush=True)
        if not cand: continue
        _, k, x, a, e, c, gaps = max(cand, key=lambda t: t[0]); x = x[:, :int((e + 2.6) * 44100)]
        # level: match loudness of the busiest half, soft limit
        # slow level riding: about half of the dynamic range is kept, so soft passages still carry on TV speakers
        hop = 4410; nb = x.shape[1] // hop + 1; pw = np.array([(x[:, i * hop:(i + 1) * hop] ** 2).mean() if i * hop < x.shape[1] else 0 for i in range(nb)]); ker = np.hanning(61); ker /= ker.sum(); env = np.sqrt(np.convolve(np.pad(pw, 30, mode='edge'), ker, 'valid')) + 1e-5
        rg = np.clip((np.sqrt((x ** 2).mean()) / env) ** 0.5, 0.55, 3.2); x = x * np.interp(np.arange(x.shape[1]), np.arange(nb) * hop + hop / 2, rg).astype(np.float32)
        r = np.sqrt((x ** 2).mean()); g = 0.115 / max(r, 1e-4); x = np.tanh(x * g * 1.05) / 1.05; x[:, :800] *= np.linspace(0, 1, 800); x[:, -60000:] *= np.linspace(1, 0, 60000)
        out = os.path.join(AS, 'music', n + '.m4a'); o = av.open(out, 'w', format='ipod', options={'movflags': 'faststart'}); s = o.add_stream('aac', rate=44100); s.bit_rate = 128000; s.layout = 'stereo'
        for i in range(0, x.shape[1], 1024):
            b = np.ascontiguousarray(x[:, i:i + 1024].astype(np.float32)); f = av.AudioFrame.from_ndarray(b, format='fltp', layout='stereo'); f.sample_rate = 44100; f.pts = i
            for p in s.encode(f): o.mux(p)
        for p in s.encode(None): o.mux(p)
        o.close(); J[n] = {'a': round(a, 4), 'b': round(e, 4), 'take': k, 'kb': os.path.getsize(out) // 1024}; print('->', n, J[n], flush=True)
    json.dump(J, open(fn, 'w'), separators=(',', ':'))


if __name__ == '__main__': (gen if sys.argv[1] == 'gen' else post)(sys.argv[2:] or list(M))
