import sys
import time

import soundfile as sf
import torch
from omnivoice import OmniVoice

text = sys.argv[1]
instruct = sys.argv[2]
out = sys.argv[3]

model = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="mps", dtype=torch.float16)
start = time.time()
audio = model.generate(text=text, instruct=instruct)
elapsed = time.time() - start
sf.write(out, audio[0], 24000)
print(f"wrote {out}: {len(audio[0]) / 24000:.1f}s audio in {elapsed:.1f}s")
