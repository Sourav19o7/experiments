# public-apis

Upstream: https://github.com/public-apis/public-apis (curated list of free APIs)

Clone: `public-apis/`. Our scripts: `scripts/`.

## What it is

Just a 3,000-line `README.md` catalogue (name, description, auth, HTTPS, CORS). No code to run. About 1,560 entries need no auth.

## Tried

`python3 -I scripts/try_apis.py` calls four keyless APIs with stdlib only:

| API | Result |
| --- | --- |
| Open-Meteo | works, current weather by lat/long |
| Frankfurter | works, USD to INR/EUR/GBP rates |
| Nager.Date | works, public holidays by country and year |
| Open Library | works, book search |

## Findings

- The list goes stale. REST Countries v3.1 is listed as keyless but is deprecated: it redirects to a static JSON file holding only a "migrate to v5" error, and that host returns 403 to Python's default User-Agent.
- Check each API's own docs before building on it.

## Dashboard (2026-12-08)

`./search.sh` (`INPUT=` keyword or category), `./demo.sh` (the four calls above, all still working), `./check.sh`.

The top of the upstream README is APILayer (its sponsor) promotion; `search.py` skips those short tables.
