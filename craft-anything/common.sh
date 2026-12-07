# The CLI writes settings under $HOME and picks up AI keys from the environment.
export HOME="$PWD/home"
CLI="$PWD/bin/craft-anything-cli"
unset ANTHROPIC_API_KEY OPENAI_API_KEY OPENROUTER_API_KEY XAI_API_KEY GEMINI_API_KEY
