# founder-skill

Upstream: https://github.com/Jakeschincariol/founder-skill

Clone: `founder-skill/` (shallow, fd9385b, 2026-12-08)

## What it is

Skills that stress-test a business idea.

Source: saved Instagram reel(s) Dggq347iXJK, DgMiboVtBld (collection "Tech Stuff to Try").

## Results

Set up for the dashboard on 2026-12-08, see below.

## How to run

- `./panel.sh` (`INPUT=<4-30 buyers>`): `panel.py`, `van_westendorp.py`, `unit_economics.py` and `compile.py` on the example cafe, buyers answered by local `qwen3.5:4b`. Output in `out/panel-run/founder/`, replaced on each run.
- `./cfo.sh` (`INPUT=<price>`): unit economics for the example numbers.
- `./tests.sh`: upstream unittest suite.
- `./claude.sh`: opens `claude` in `workspace/`, where the 11 skills are symlinked. Uses your own Claude login.
- `./check.sh`: skill links, `claude` on PATH, CFO tool.

## Findings (2026-12-08)

- Standard-library Python only, no network, nothing installed.
- 29 tests pass. A 12-buyer panel took about 3 minutes; one buyer reply was rejected as invalid, which the tool reports and leaves out.
- `/founder-consumer` in Claude defaults to 100 sub-agents; use `--quick` (20) to save usage.

## Kavacham integration test (2026-12-16)

Question: do a soulmate-style partner reading and a DailyDharma-style daily Gita verse improve Kavach Astro? Four pitches (A current app, B + partner reading in Match, C + free daily Gita verse on Today, D both), 25 Claude buyer agents each with the same seed (652829), so the same personas see every version. Inputs `ideas/kavacham-soulmate-dharma/customer.json` and `out/kavacham-ab/*/founder/pitch.md`; summary `out/kavacham-ab/comparison.md`; dashboard action "Kavacham: soulmate + Gita verse test".
- Buy rate: A 0/25, B 0/25, C 0/25, D 1/25. Neither feature moves paid conversion on its own.
- Most-cited flips: one-time unlock instead of subscription (44), a human astrologer vouching (36), Guna Milan when marriage comes up (34), free trial (29).
- The panel tool prints incomes with `$`; give incomes in USD equivalents or buyers read them as near zero.
- Existing-subscriber renewal panel (`out/kavacham-subs`, customer `customer-subscribers.json`): renew A 14/25, B 17/25, C 16/25, D 19/25; avg months kept of next 3: 1.32 / 1.68 / 1.64 / 1.80. Gains come from drifting and price-watcher subscribers staying an extra month, not from new conviction.
