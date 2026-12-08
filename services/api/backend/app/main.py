from __future__ import annotations

import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from .routers import business, carbon, catalog, city, clusters, explainer, factories, microgrid, onboarding

app = FastAPI(
    title="Noonshift API",
    description="Circular Carbon Intelligence backend. Every computed field traces to a "
                "real function call in app/engine, app/intelligence, or ml/ over "
                "real-or-calibrated data (data-pipeline/). Symbiosis matching (ml/symbiosis_model.py) "
                "and the tool-calling explainer (ml/explainer.py, Ollama llama3.1:8b + "
                "deterministic fallback) are live as of Phase 3c/3d.",
    version="0.3.0",
)

# The Noonshift web app reaches this API through its own server-side proxy (/core/* in
# apps/web/next.config.ts), so browsers never call it cross-origin and no CORS is needed.
# Set CORS_ALLOW_ORIGINS to a comma-separated list to allow a separate frontend origin.
_DEFAULT_CORS_ORIGINS = ""
CORS_ORIGINS = [
    o.strip() for o in os.environ.get("CORS_ALLOW_ORIGINS", _DEFAULT_CORS_ORIGINS).split(",") if o.strip()
]

# The bulk factory listing is ~1 MB of JSON; compressed it is a fraction of that.
app.add_middleware(GZipMiddleware, minimum_size=1024)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(status_code=500, content={"detail": "internal error", "type": type(exc).__name__})


app.include_router(clusters.router)
app.include_router(factories.router)
app.include_router(catalog.router)
app.include_router(onboarding.router)
app.include_router(explainer.router)
app.include_router(explainer.global_router)
app.include_router(business.router)
app.include_router(microgrid.router)
app.include_router(city.router)
app.include_router(carbon.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
