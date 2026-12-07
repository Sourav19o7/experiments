# experiments

A sandbox for trying out GitHub repos and open source projects. Nothing here is production code. Each experiment lives in its own subfolder so projects never touch each other.

## Layout

```
experiments/
  <experiment-name>/
    NOTES.md            what we tried, commands that worked, results
    <cloned-repo>/      untouched clone of the upstream project
```

| Folder | Upstream | What it is | Status |
| --- | --- | --- | --- |
| `omnivoice/` | [k2-fsa/OmniVoice](https://github.com/k2-fsa/OmniVoice) | Voice cloning TTS for 600+ languages | runs locally on MPS (voice design works) |
| `heygem/` | [duixcom/Duix-Avatar](https://github.com/duixcom/Duix-Avatar) (formerly HeyGem.ai) | Offline AI avatar / digital human video generation | cloned, needs NVIDIA GPU, cannot run on this Mac |
| `open-generative-ai/` | [Anil-matcha/Open-Generative-AI](https://github.com/Anil-matcha/Open-Generative-AI) | Self-hosted AI image and video generation studio | web UI runs; generation needs a MuAPI key |
| `public-apis/` | [public-apis/public-apis](https://github.com/public-apis/public-apis) | Curated list of free public APIs | 4 keyless APIs tried, see NOTES.md |
| `sellbird/` | [ethanplusai/sellbird](https://github.com/ethanplusai/sellbird) (formerly Harvey) | Open-source cold outreach agent for Claude Code / Codex | cloned, not run |
| `supoclip/` | [FujiwaraChoki/supoclip](https://github.com/FujiwaraChoki/supoclip) | Open-source OpusClip alternative that cuts long videos into shorts | cloned, not run |
| `tradingagents/` | [TauricResearch/TradingAgents](https://github.com/TauricResearch/TradingAgents) | Multi-agent LLM trading research framework | runs locally on Ollama (2026-12-08) |
| `trader-skill/` | [Jakeschincariol/trader-skill](https://github.com/Jakeschincariol/trader-skill) | 11 Claude skills for investing | cloned, not run |
| `day-trader-skill/` | [Jakeschincariol/day-trader-skill](https://github.com/Jakeschincariol/day-trader-skill) | 11 Claude skills for day trading | cloned, not run |
| `youtube-agent-skill/` | [Jakeschincariol/youtube-agent-skill](https://github.com/Jakeschincariol/youtube-agent-skill) | 11 Claude skills for running a YouTube channel | cloned, not run |
| `skill-distill/` | [sybil-solutions/skill-distill](https://github.com/sybil-solutions/skill-distill) | Turns a Claude Code or Codex session into a skill for open-weight models | cloned, not run |
| `craft-anything/` | [storytold/craft-anything](https://github.com/storytold/craft-anything) | Studies a site, app or game and has an agent build a clean-room version | cloned, not run |
| `freellmapi/` | [tashfeenahmed/freellmapi](https://github.com/tashfeenahmed/freellmapi) | One endpoint over many free LLM tiers | cloned, not run |
| `content-skills/` | [vyralcontent/content-skills](https://github.com/vyralcontent/content-skills) | Short-form hook and script skills | cloned, not run |
| `higgsfield-skills/` | [higgsfield-ai/skills](https://github.com/higgsfield-ai/skills) | Higgsfield generation skills, shown for virality prediction | cloned, not run |
| `cad-mcp/` | [daobataotie/CAD-MCP](https://github.com/daobataotie/CAD-MCP) | CAD MCP server | cloned, not run |
| `autocad-mcp/` | [puran-water/autocad-mcp](https://github.com/puran-water/autocad-mcp) | AutoCAD LT MCP server | cloned, not run |
| `multicad-mcp/` | [AnCode666/multiCAD-mcp](https://github.com/AnCode666/multiCAD-mcp) | MCP server for several CAD programs | cloned, not run |
| `remotion/` | [remotion-dev/remotion](https://github.com/remotion-dev/remotion) | Videos written in React | cloned, not run |
| `hyperframes/` | [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | Agent-driven video and motion graphics | cloned, not run |
| `ffmpeg/` | [FFmpeg/FFmpeg](https://github.com/FFmpeg/FFmpeg) | Audio and video conversion | cloned, not run |
| `whisper/` | [openai/whisper](https://github.com/openai/whisper) | Speech-to-text | cloned, not run |
| `yt-dlp/` | [yt-dlp/yt-dlp](https://github.com/yt-dlp/yt-dlp) | Video downloader | cloned, not run |
| `app-store-review-skill/` | [safaiyeh/app-store-review-skill](https://github.com/safaiyeh/app-store-review-skill) | App Store Review Guidelines checker skill | used on 2026-12-08, report in `out/` |
| `claude-bughunter/` | [elementalsouls/Claude-BugHunter](https://github.com/elementalsouls/Claude-BugHunter) | Bug-hunting and security testing skills | cloned, not run |
| `rtk/` | [rtk-ai/rtk](https://github.com/rtk-ai/rtk) | CLI that shortens command output before an agent reads it | cloned, not run |
| `caveman/` | [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) | Terse-output skills to save tokens | cloned, not run |
| `graphify/` | [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) | Knowledge graph of a codebase for agents | cloned, not run |
| `superpowers/` | [obra/superpowers](https://github.com/obra/superpowers) | Plan-first development skills | cloned, not run |
| `diagram-design/` | [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design) | Skill that draws diagrams in your brand style | cloned, not run |
| `cli-anything/` | [HKUDS/CLI-Anything](https://github.com/HKUDS/CLI-Anything) | Lets agents drive desktop software through CLIs | cloned, not run |
| `founder-skill/` | [Jakeschincariol/founder-skill](https://github.com/Jakeschincariol/founder-skill) | Skills that stress-test a business idea | cloned, not run |
| `napkin/` | [blader/napkin](https://github.com/blader/napkin) | Per-repo file of the agent's own mistakes | cloned, not run |
| `ponytail/` | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | Skill that makes the agent write less code | cloned, not run |
| `claude-mem/` | [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | Persistent memory across agent sessions | cloned, not run |
| `awesome-design-md/` | [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | DESIGN.md files modelled on well-known sites | cloned, not run |
| `find-skills/` | [vercel-labs/skills](https://github.com/vercel-labs/skills) | Searches for and installs agent skills | cloned, not run |
| `userinterface-wiki/` | [raphaelsalaja/userinterface-wiki](https://github.com/raphaelsalaja/userinterface-wiki) | UI and animation principles credited in the UX reel | cloned, not run |
| `generative-media-skills/` | [SamurAIGPT/Generative-Media-Skills](https://github.com/SamurAIGPT/Generative-Media-Skills) | Image and video generation skills | cloned, not run |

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
