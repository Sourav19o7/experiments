const config = {};

// Applied once only, so an endpoint removed in the UI stays removed.
if (process.argv[2] === 'first-boot') {
  config.customProviders = [{
    baseUrl: 'http://127.0.0.1:11434/v1',
    label: 'Ollama (local)',
    models: [
      { model: 'qwen3.5:4b', supportsTools: true },
      { model: 'qwen3.5-4b-64k', supportsTools: true, contextWindow: 65536 },
    ],
  }];
}

const keys = Object.entries({
  google: 'GOOGLE_API_KEY',
  groq: 'GROQ_API_KEY',
  openrouter: 'OPENROUTER_API_KEY',
  mistral: 'MISTRAL_API_KEY',
  nvidia: 'NVIDIA_API_KEY',
  cohere: 'COHERE_API_KEY',
}).flatMap(([platform, env]) => (process.env[env] ? [{ platform, key: process.env[env] }] : []));
if (keys.length) config.keys = keys;

if (Object.keys(config).length) process.stdout.write(JSON.stringify(config));
