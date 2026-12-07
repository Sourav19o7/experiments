# TradingAgents

Upstream: https://github.com/TauricResearch/TradingAgents

Clone: `TradingAgents/` (shallow)

## What it is

Multi-agent LLM trading research framework. Apache-2.0. The current code is TypeScript under src/.

Source: @laeshaai Instagram reel(s) DglrXrXKr1u.

## Run it

```sh
./run.sh                      # interactive
./run.sh -p "question"        # one question
```

## Setup (2026-12-08)

- Built from source: `npm ci --ignore-scripts && npm run build` in `TradingAgents/` (Node 26).
- Model: `ollama create qwen3.5-4b-64k -f Modelfile` (same weights as `qwen3.5:4b`, 64K context instead of the 4K it loaded with; 5.2 GB loaded).
- 32K is too small: the app estimates 2 chars per token and reserves a quarter of the window for output, so every interactive question failed with a context error (33,021 needed) while `-p` just fit (32,166).
- `run.sh` unsets `ANTHROPIC_API_KEY`, turns off sync and the update check, and sets `HOME` to `home/`.
- Without the `HOME` override it loads every skill in `~/.agents/skills` (148) and fails with a context error.
- No Tauric key, so data is Yahoo prices only (no filings, statements or news).

## Results

- AAPL 6-month question: 86 s, 45K input / 966 output tokens, tools `price_history` then `returns_risk`.
- Return 16.08%, volatility 27.09%, max drawdown -11.05% and its dates matched an independent recomputation from Yahoo adjusted closes (raw response in `out/aapl-6mo.json`).
- The model's closing interpretation of the Sharpe ratio (1.24) was wrong. Trust the tool figures over its commentary.
- Specialist sub-agents were not exercised.
- Interactive mode (64K): no context errors. `/exit` or Ctrl+D leaves; typing `exit` is sent as a question.
- Without a Tauric key, profit and valuation questions cannot be answered (statements and profiles are locked), and the 4B model retries failing tools for over a minute.
- "NVDA vs AMD over the last year" took 2 min and fetched Dec 2024 to Dec 2025, a year stale. Check the date range in every answer.
