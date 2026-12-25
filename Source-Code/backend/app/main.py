from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.routers import (
    auth,
    breakdowns,
    dashboard,
    machines,
    notifications,
    reports,
    services,
    sync,
    workshops,
)

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="REST API for Workshop Machine Maintenance Management",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
async def health_check():
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "supabase_configured": settings.is_supabase_configured,
        "demo_mode": settings.allow_demo_mode and not settings.is_supabase_configured,
    }


app.include_router(auth.router)
app.include_router(workshops.router)
app.include_router(machines.router)
app.include_router(services.router)
app.include_router(breakdowns.router)
app.include_router(notifications.router)
app.include_router(dashboard.router)
app.include_router(reports.router)
app.include_router(sync.router)
