from pydantic import BaseModel


class ProfileLink(BaseModel):
    label: str = ""
    url: str = ""


class ProfileOut(BaseModel):
    display_name: str = ""
    headline: str = ""
    bio: str = ""
    avatar_url: str | None = None
    links: list[ProfileLink] = []


class ProfileUpdate(BaseModel):
    display_name: str = ""
    headline: str = ""
    bio: str = ""
    avatar_url: str | None = None
    links: list[ProfileLink] = []
