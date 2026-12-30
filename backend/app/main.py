from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.database import Base, apply_schema_migrations, engine
from app.routes import api_router

APP_TITLE = "Vether Forex"
APP_DESCRIPTION = "Professional Trading Journal Platform"
APP_VERSION = "1.0.0"
API_PREFIX = "/api"
CORS_ORIGINS = ("http://localhost:5173", "http://localhost:3000")
HEALTH_STATUS = "healthy"
STATIC_DIR = Path(__file__).resolve().parent.parent / "static"


def initialize_database() -> None:
    Base.metadata.create_all(bind=engine)
    apply_schema_migrations()


def configure_static_routes(app: FastAPI) -> None:
    if not STATIC_DIR.exists():
        @app.get("/")
        async def root():
            return {
                "message": "Welcome to Vether Forex API",
                "version": app.version,
                "docs": "/docs",
            }
        return

    assets_dir = STATIC_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")
        candidate = (STATIC_DIR / full_path).resolve()
        if (
            full_path
            and candidate.is_file()
            and candidate.is_relative_to(STATIC_DIR.resolve())
        ):
            return FileResponse(candidate)
        return FileResponse(STATIC_DIR / "index.html")


initialize_database()

app = FastAPI(
    title=APP_TITLE,
    description=APP_DESCRIPTION,
    version=APP_VERSION,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(CORS_ORIGINS),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=API_PREFIX)


@app.get("/health")
async def health_check():
    return {"status": HEALTH_STATUS}


configure_static_routes(app)
