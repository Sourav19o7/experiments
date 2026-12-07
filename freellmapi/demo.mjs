import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(process.env.FREEAPI_DB_PATH, { readOnly: true });
const key = db.prepare("SELECT value FROM settings WHERE key = 'unified_api_key'").get().value;
db.close();

// Always the local model: "auto" can route to anonymous third-party providers.
const model = 'qwen3.5:4b';
const prompt = process.env.INPUT || 'Say in one sentence what an API gateway does.';
const res = await fetch(`http://127.0.0.1:${process.env.PORT}/v1/chat/completions`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
  body: JSON.stringify({
    model,
    messages: [{ role: 'user', content: prompt }],
    reasoning_effort: 'none',
    max_tokens: 600,
  }),
  signal: AbortSignal.timeout(280_000),
});
const body = await res.json();
if (!res.ok || !body.choices?.[0]?.message?.content) {
  console.error(`HTTP ${res.status}`, JSON.stringify(body).slice(0, 800));
  process.exit(1);
}
console.log(`Prompt:   ${prompt}`);
console.log(`Model:    ${body.model} (routed via ${res.headers.get('x-routed-via') ?? 'unknown'})`);
console.log(`Tokens:   ${body.usage?.total_tokens ?? '?'}`);
console.log(`\n${body.choices[0].message.content.trim()}`);
