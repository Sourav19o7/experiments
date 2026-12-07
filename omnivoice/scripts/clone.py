import sys
import time

import soundfile as sf
import torch
from omnivoice import OmniVoice

text, ref_audio, ref_text_file, out = sys.argv[1:5]
with open(ref_text_file) as f:
    ref_text = " ".join(f.read().split())

model = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="mps", dtype=torch.float16)
start = time.time()
audio = model.generate(text=text, ref_audio=ref_audio, ref_text=ref_text)
elapsed = time.time() - start
sf.write(out, audio[0], 24000)
print(f"wrote {out}: {len(audio[0]) / 24000:.1f}s audio in {elapsed:.1f}s")
