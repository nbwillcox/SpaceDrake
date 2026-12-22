"""Private helper node for the SpaceDrake score: MiniMax Music 3 text encode with a minimum length.
The model may only end the piece once min_duration has passed. Nothing in ComfyUI itself is changed on disk."""
from comfy.ldm.minimax_music import ar as AR
from comfy.ldm.minimax_music.prompt import SPECIAL_TOKEN_IDS
from comfy_extras.nodes_minimax_music import MiniMaxMusic3TextEncode as Base

class MiniMaxMusic3TextEncodeMin:
    @classmethod
    def INPUT_TYPES(cls):
        return {'required': {'clip': ('CLIP',), 'caption': ('STRING', {'multiline': True}), 'lyrics': ('STRING', {'multiline': True}), 'seed': ('INT', {'default': 0, 'min': 0, 'max': 2 ** 53}), 'min_duration': ('FLOAT', {'default': 100.0, 'max': 360.0}), 'max_duration': ('FLOAT', {'default': 150.0, 'max': 360.0}), 'cfg_scale': ('FLOAT', {'default': 1.7}), 'top_k': ('INT', {'default': 50})}}
    RETURN_TYPES = ('CONDITIONING', 'FLOAT'); FUNCTION = 'go'; CATEGORY = 'spacedrake'

    def go(self, clip, caption, lyrics, seed, min_duration, max_duration, cfg_scale, top_k):
        C, need, seen = AR.MiniMaxMusic3AR, round(min_duration * AR.AUDIO_FRAMES_PER_SECOND), [0]; old = C._sample_c0

        def sample(self, hidden, cfg, k, generator, vocab_mask):
            seen[0] += 1
            if seen[0] > need: return old(self, hidden, cfg, k, generator, vocab_mask)
            if self.model.pruned_lm_head:
                g = self._guided_c0(self.model.lm_head_pruned(hidden).float(), cfg, k).clone(); g[..., 0] = -float('inf'); code = AR.sample_topk(g, k, generator); return code - 1, code, 0
            m = vocab_mask.clone(); m[SPECIAL_TOKEN_IDS['<|audio_end|>']] = True; return old(self, hidden, cfg, k, generator, m)
        C._sample_c0 = sample
        try: r = Base.execute(clip, caption, lyrics, seed, max_duration, cfg_scale, top_k)
        finally: C._sample_c0 = old
        return tuple(r.args)

NODE_CLASS_MAPPINGS = {'MiniMaxMusic3TextEncodeMin': MiniMaxMusic3TextEncodeMin}
