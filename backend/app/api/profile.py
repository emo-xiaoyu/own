from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.profile import Profile
from app.models.user import User
from app.schemas.profile import ProfileLink, ProfileOut, ProfileUpdate

router = APIRouter(prefix="/profile", tags=["profile"])


def _to_out(profile: Profile | None) -> ProfileOut:
    if profile is None:
        return ProfileOut()
    return ProfileOut(
        display_name=profile.display_name,
        headline=profile.headline,
        bio=profile.bio,
        avatar_url=profile.avatar_url,
        links=[ProfileLink(**link) for link in (profile.links or [])],
    )


@router.get("", response_model=ProfileOut)
async def get_profile(db: AsyncSession = Depends(get_db)):
    """公开接口：主页展示用。"""
    profile = (await db.scalars(select(Profile).limit(1))).first()
    return _to_out(profile)


@router.put("", response_model=ProfileOut)
async def update_profile(
    body: ProfileUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    profile = await db.scalar(select(Profile).where(Profile.user_id == user.id))
    if profile is None:
        profile = Profile(user_id=user.id)
        db.add(profile)
    profile.display_name = body.display_name
    profile.headline = body.headline
    profile.bio = body.bio
    profile.avatar_url = body.avatar_url
    profile.links = [link.model_dump() for link in body.links]
    await db.commit()
    await db.refresh(profile)
    return _to_out(profile)
