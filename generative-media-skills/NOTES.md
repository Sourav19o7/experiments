# Generative-Media-Skills

Upstream: https://github.com/SamurAIGPT/Generative-Media-Skills

Clone: `Generative-Media-Skills/` (shallow, 66b55e2, 2026-12-08)

## What it is

Image and video generation skills.

Source: saved Instagram reel(s) DgXqkwwRha_ (collection "Tech Stuff to Try").

## Results

Set up for the dashboard on 2026-12-08, see below.

## How to run

- `./dryrun.sh` (`INPUT="<logo idea>"`): runs upstream `create-logo.sh` with `curl` replaced by `shim/curl` and the network denied by `sandbox-exec`.
- `./models.sh`, `./recipes.sh` (`INPUT="<words>"`): `catalogue.py` over `schema_data.json` and `library/*/*/SKILL.md`.
- `./check.sh`: catalogue and dry-run guard.

## Findings (2026-12-08)

- Every script and recipe calls `api.muapi.ai`, billed per generation (https://muapi.ai/pricing); no free tier is stated there or on the home page. `muapi-cli` was not installed and the skills were not linked into an agent.
- The scripts read `MUAPI_KEY`, which `dashboard/env.sh` does not strip (its pattern needs `_API_KEY`).
- Several scripts save a pasted key to `.env` in whatever folder they run from; `upload.sh` sends local files to MuAPI's CDN.
- 60 SKILL.md files carry `acceptLicenseTerms: true` in their front matter.
- Some recipes make images of real people (`selfie-with-celebrities`) or set the model's moderation to `low`.
