# Sourced by experiment scripts from inside the experiment folder.
# Drops keys inherited from the shell so nothing bills by accident, then loads this experiment's own .env.
for v in $(env | sed -n 's/^\([A-Za-z_][A-Za-z0-9_]*\)=.*/\1/p' | grep -E '(_API_KEY|_AUTH_TOKEN|_SECRET|_SECRET_KEY|_ACCESS_TOKEN|_API_TOKEN)$'); do unset "$v"; done
if [ -f .env ]; then set -a; . ./.env; set +a; fi
