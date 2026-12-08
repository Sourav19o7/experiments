# caveman

Upstream: https://github.com/JuliusBrussee/caveman

Clone: `caveman/` (shallow, c1b12c1, 2026-12-08)

## What it is

Terse-output skills to save tokens.

Source: saved Instagram reel(s) Dge4OWGNeL1 (collection "Tech Stuff to Try").

## Results

Cloned, not run.

## How to run

- `./compare.sh` (`INPUT="<question>"`): three arms on `qwen3.5:4b`, replies in `out/`.
- `./shrink.sh` (`INPUT=<file>`): `src/mcp-servers/caveman-shrink/compress.js`, writes `out/shrunk.md`.
- `./claude.sh`: `claude` in `workspace/`, 6 voice/commit/review skills symlinked. Cloud and `compress` skills left out.

## Results (2026-12-08)

- Tokens: no instruction 935, "Answer concisely." 71, caveman 68. Almost all the saving comes from asking for brevity at all, which matches upstream's own 3% figure. Both short answers from the small model were vague.
- Shrink: `dashboard/CONTRACT.md` 3938 to 3826 characters.
- You already have caveman skills installed globally in `~/.agents/skills` (not from this experiment, left unchanged), so a normal `claude` session sees them anyway.
- Not run: `npx @caveman-ai/cli@latest`. It finds your agents and logins and rewires them through a local proxy; Auto routing needs a Caveman account; the `caveman-setup` and related skills send LLM traffic through `gateway.caveman.so` if used that way. `caveman-compress` sends file text to a model provider.
- README opens with an advert for the "Caveman Code" app.
