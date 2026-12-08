# Setup

You need **Python 3.12+** and **Node 20+**.

```bash
git clone https://github.com/shreyascoder2006/novastars.git
cd novastars
make setup     # Python and Node dependencies
make seed      # create the database and load 120 synthetic factories
make dev       # API on :8811 and Noonshift on http://localhost:3100
```

On Windows without `make`, the same tasks run through Node:

```powershell
node scripts/noonshift.mjs setup
node scripts/noonshift.mjs seed
node scripts/noonshift.mjs dev          # both
node scripts/noonshift.mjs dev api      # or one: api, web
```

Set `PYTHON` to use a particular interpreter (`$env:PYTHON = "C:\path\to\python.exe"`). A virtual environment is recommended.

| Port | Service |
|---|---|
| 3100 | Noonshift web app |
| 8811 | FastAPI (docs at `/docs`) |

## Configuration

Everything is optional for a local demo. Copy `apps/web/.env.example` to `apps/web/.env.local` to set:

| Variable | Effect |
|---|---|
| `API_ORIGIN` | Where `/core/*` is proxied (default `http://127.0.0.1:8811`) |
| `DATABASE_URL` | Postgres for the plant state; without it the plant state lives in server memory and resets on restart |
| `ANTHROPIC_API_KEY` | Lets the plant assistant use Claude; it answers on the device without it |
| `SESSION_SECRET`, `OWNER_PIN`, `SUPERVISOR_PIN`, `MISTRI_PIN` | Production sign-in |
| `WHATSAPP_*` | WhatsApp alerts and repair approvals |

The API uses SQLite at `services/api/backend/noonshift.db` by default. For the JARVIS explainer, run Ollama locally with `llama3.1:8b`; without it the explainer still answers through its deterministic fallback.

## Signing in

Choose a role on the landing page. The demo signs you in. Demo PINs are Owner 1200, Supervisor 1111 and Mistri 2222; set your own in production.

## Retraining

See [MODELS.md](MODELS.md). Trained models are already in the project, so this is optional.

## If something goes wrong

| Problem | Fix |
|---|---|
| City, grid or carbon pages are empty | The API is not running. Start it with `make dev` |
| "No database found" | Run `make seed` |
| Port already in use | Another copy is running. Use it, or stop it |
| 3D is slow | Turn on hardware acceleration in the browser |
| First visit to a page is slow | The development server builds each page once. `npm run build && npm start` in `apps/web` avoids it |
| Maps are blank | They need internet |
| Old pictures on the landing page | Delete `apps/web/.next/dev/cache/images` |
