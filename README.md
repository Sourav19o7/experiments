# experiments

A sandbox for trying out GitHub repos and open source projects. Nothing here is production code. Each experiment lives in its own subfolder so projects never touch each other.

## Dashboard

Double-click `Experiments.command` (or run `./Experiments.command`) to check, run, edit, delete and add keys for every experiment at http://127.0.0.1:8700. New experiments appear as "not set up" until they have an `experiment.json` (see `dashboard/CONTRACT.md`).

The board opens on a grid of experiment cards. Click a status count or a category chip to filter, press `/` to search, and open a card to run it. On a card, `←` and `→` (or `k` and `j`) step to the previous and next experiment and `Esc` goes back to the grid.

![The dashboard home: status overview, category tabs and a card for every experiment](docs/dashboard-home.jpg)

| List view | An experiment page |
| --- | --- |
| ![The same experiments as a compact list](docs/dashboard-list.jpg) | ![An experiment page with its cover screenshot, run actions and verified note](docs/dashboard-experiment.jpg) |

Cards without a screenshot yet show a placeholder. Screenshots are added as each experiment is tried, in `<experiment>/shots/`.

## Layout

```
experiments/
  <experiment-name>/
    NOTES.md            what we tried, commands that worked, results
    <cloned-repo>/      untouched clone of the upstream project
```

| Folder | Upstream | What it is | Status |
| --- | --- | --- | --- |
| `omnivoice/` | [k2-fsa/OmniVoice](https://github.com/k2-fsa/OmniVoice) | Voice cloning TTS for 600+ languages | works: voice design, cloning, web UI |
| `heygem/` | [duixcom/Duix-Avatar](https://github.com/duixcom/Duix-Avatar) (formerly HeyGem.ai) | Offline AI avatar / digital human video generation | blocked: needs an NVIDIA GPU |
| `open-generative-ai/` | [Anil-matcha/Open-Generative-AI](https://github.com/Anil-matcha/Open-Generative-AI) | Self-hosted AI image and video generation studio | local image generation works; web studio needs a paid MuAPI key |
| `public-apis/` | [public-apis/public-apis](https://github.com/public-apis/public-apis) | Curated list of free public APIs | works: search and keyless demo |
| `sellbird/` | [ethanplusai/sellbird](https://github.com/ethanplusai/sellbird) (formerly Harvey) | Open-source cold outreach agent for Claude Code / Codex | demo works with invented contacts; real setup untested |
| `supoclip/` | [FujiwaraChoki/supoclip](https://github.com/FujiwaraChoki/supoclip) | Open-source OpusClip alternative that cuts long videos into shorts | local clipping works with Whisper and Ollama; web sign-up and upload untested |
| `tradingagents/` | [TauricResearch/TradingAgents](https://github.com/TauricResearch/TradingAgents) | Multi-agent LLM trading research framework | price questions work on Ollama; fundamentals need a Tauric key |
| `trader-skill/` | [Jakeschincariol/trader-skill](https://github.com/Jakeschincariol/trader-skill) | 11 Claude skills for investing | works: tests and offline demo |
| `day-trader-skill/` | [Jakeschincariol/day-trader-skill](https://github.com/Jakeschincariol/day-trader-skill) | 11 Claude skills for day trading | works: tests and offline replay |
| `instagram-agent-skill/` | [Jakeschincariol/instagram-agent-skill](https://github.com/Jakeschincariol/instagram-agent-skill) | 13 Claude skills for running an Instagram account | works: five tools run on samples |
| `playwright-skill/` | [lackeyjb/playwright-skill](https://github.com/lackeyjb/playwright-skill) | Claude skill that writes and runs Playwright browser automation | unit tests pass; browser not downloaded yet |
| `youtube-agent-skill/` | [Jakeschincariol/youtube-agent-skill](https://github.com/Jakeschincariol/youtube-agent-skill) | 11 Claude skills for running a YouTube channel | works: tools run on samples |
| `skill-distill/` | [sybil-solutions/skill-distill](https://github.com/sybil-solutions/skill-distill) | Turns a Claude Code or Codex session into a skill for open-weight models | works: trial on local model |
| `craft-anything/` | [storytold/craft-anything](https://github.com/storytold/craft-anything) | Studies a site, app or game and has an agent build a clean-room version | inspect works; build step untested |
| `freellmapi/` | [tashfeenahmed/freellmapi](https://github.com/tashfeenahmed/freellmapi) | One endpoint over many free LLM tiers | works with local Ollama |
| `content-skills/` | [vyralcontent/content-skills](https://github.com/vyralcontent/content-skills) | Short-form hook and script skills | works; skills promote the sponsor's product |
| `higgsfield-skills/` | [higgsfield-ai/skills](https://github.com/higgsfield-ai/skills) | Higgsfield generation skills, shown for virality prediction | local assembly works; generation needs paid credits |
| `cad-mcp/` | [daobataotie/CAD-MCP](https://github.com/daobataotie/CAD-MCP) | CAD MCP server | blocked: needs Windows and CAD software |
| `autocad-mcp/` | [puran-water/autocad-mcp](https://github.com/puran-water/autocad-mcp) | AutoCAD LT MCP server | headless drawing works; AutoCAD backend needs Windows |
| `multicad-mcp/` | [AnCode666/multiCAD-mcp](https://github.com/AnCode666/multiCAD-mcp) | MCP server for several CAD programs | blocked: needs Windows |
| `remotion/` | [remotion-dev/remotion](https://github.com/remotion-dev/remotion) | Videos written in React | works: renders and Studio |
| `hyperframes/` | [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | Agent-driven video and motion graphics | works: renders and Studio |
| `ffmpeg/` | [FFmpeg/FFmpeg](https://github.com/FFmpeg/FFmpeg) | Audio and video conversion | works: built from source |
| `whisper/` | [openai/whisper](https://github.com/openai/whisper) | Speech-to-text | works |
| `yt-dlp/` | [yt-dlp/yt-dlp](https://github.com/yt-dlp/yt-dlp) | Video downloader | works |
| `app-store-review-skill/` | [safaiyeh/app-store-review-skill](https://github.com/safaiyeh/app-store-review-skill) | App Store Review Guidelines checker skill | used on a private app; search and sample review work |
| `claude-bughunter/` | [elementalsouls/Claude-BugHunter](https://github.com/elementalsouls/Claude-BugHunter) | Bug-hunting and security testing skills | works offline; authorised systems only |
| `rtk/` | [rtk-ai/rtk](https://github.com/rtk-ai/rtk) | CLI that shortens command output before an agent reads it | works: shortened command output verified |
| `caveman/` | [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) | Terse-output skills to save tokens | partial: comparison runs on local model |
| `graphify/` | [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) | Knowledge graph of a codebase for agents | works: mapped a folder |
| `superpowers/` | [obra/superpowers](https://github.com/obra/superpowers) | Plan-first development skills | works; already installed as a plugin |
| `diagram-design/` | [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design) | Skill that draws diagrams in your brand style | works; installed as a global skill |
| `cli-anything/` | [HKUDS/CLI-Anything](https://github.com/HKUDS/CLI-Anything) | Lets agents drive desktop software through CLIs | partial: draw.io and Ollama wrappers work |
| `founder-skill/` | [Jakeschincariol/founder-skill](https://github.com/Jakeschincariol/founder-skill) | Skills that stress-test a business idea | works; installed in product-project |
| `napkin/` | [blader/napkin](https://github.com/blader/napkin) | Per-repo file of the agent's own mistakes | works |
| `ponytail/` | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | Skill that makes the agent write less code | works: tests pass |
| `claude-mem/` | [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | Persistent memory across agent sessions | works on local model; installer shows adverts and defaults to analytics |
| `awesome-design-md/` | [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | DESIGN.md files modelled on well-known sites | works: search and preview |
| `find-skills/` | [vercel-labs/skills](https://github.com/vercel-labs/skills) | Searches for and installs agent skills | works: search only |
| `userinterface-wiki/` | [raphaelsalaja/userinterface-wiki](https://github.com/raphaelsalaja/userinterface-wiki) | UI and animation principles credited in the UX reel | partial: search and text preview |
| `generative-media-skills/` | [SamurAIGPT/Generative-Media-Skills](https://github.com/SamurAIGPT/Generative-Media-Skills) | Image and video generation skills | partial: generation needs a paid key |
| `universal-connector/` | [abdus/universal-connector](https://github.com/abdus/universal-connector) | Local MCP server that gives agents your WhatsApp | partial: server and tools run; linking an account untested |
| `tether/` | ours, no upstream | Particle orb on the Mac joined to phones and AirPods by threads of particles, or a human figure that mirrors your body in a space landscape, with superpowers set off by hand movements | works in simulation; real phone, AirPods and live body mirroring untested |

Source of the first two: an Instagram reel listing free GitHub alternatives to paid AI tools. Its third repo, [cjpais/Handy](https://github.com/cjpais/Handy) (offline speech-to-text app), is not cloned yet.

## Adding a new experiment

1. `mkdir <experiment-name>` and clone the repo inside it: `git clone --depth 1 <url> <experiment-name>/<repo>`
2. Add `<experiment-name>/NOTES.md` and record setup steps and findings as you go.
3. Add a row to the table above.

## Rules

- Keep each upstream clone unmodified where possible. Put our own scripts and configs next to the clone, not inside it.
- Use a separate virtual environment or container per experiment. Do not install into the system Python.
- Never commit API keys or downloaded model weights.
- Check each project's license before reusing anything outside this folder.
