from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import get_settings
from app.core.security import create_demo_token, get_current_user
from app.core.store import get_store
from app.models.schemas import (
    LoginRequest,
    ProfileOut,
    ProfileUpdate,
    RegisterRequest,
)

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


@router.get("/me", response_model=ProfileOut)
async def get_me(user: ProfileOut = Depends(get_current_user)):
    return user


@router.put("/me", response_model=ProfileOut)
async def update_me(
    body: ProfileUpdate,
    user: ProfileOut = Depends(get_current_user),
):
    store = get_store()
    updates = body.model_dump(exclude_none=True)
    updated = await store.update_profile(str(user.id), updates)
    if not updated:
        raise HTTPException(status_code=404, detail="Profile not found.")
    return updated


@router.post("/login")
async def demo_login(body: LoginRequest):
    settings = get_settings()
    if settings.is_supabase_configured:
        raise HTTPException(
            status_code=400,
            detail="Use Supabase Auth client directly when Supabase is configured.",
        )
    store = get_store()
    profile = await store.verify_demo_credentials(body.email, body.password)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    token = create_demo_token(str(profile.id), profile.email, profile.role.value)
    return {"access_token": token, "token_type": "bearer", "user": profile}


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def demo_register(body: RegisterRequest):
    settings = get_settings()
    if settings.is_supabase_configured:
        raise HTTPException(
            status_code=400,
            detail="Use Supabase Auth client directly when Supabase is configured.",
        )
    store = get_store()
    existing = await store.find_profile_by_email(body.email)
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered.")
    profile = await store.register_demo_user(
        email=body.email,
        password=body.password,
        full_name=body.full_name,
        role=body.role,
        workshop_name=body.workshop_name,
        phone=body.phone,
    )
    token = create_demo_token(str(profile.id), profile.email, profile.role.value)
    return {"access_token": token, "token_type": "bearer", "user": profile}
