from datetime import datetime

from pydantic import BaseModel, Field


class PlantRequest(BaseModel):
    message: str = Field(min_length=1, max_length=120)
    author: str = Field(default="", max_length=16)


class PlantOut(BaseModel):
    """生长中的作物。species/message 成熟前不揭晓（None）。"""

    id: int
    species: str | None = None
    message: str | None = None
    author: str
    stage: str  # sprout / grow / bloom / ready
    hours_left: int
    planted_at: datetime


class GardenOut(BaseModel):
    capacity: int
    plants: list[PlantOut]


class BasketItemOut(BaseModel):
    id: int
    species: str
    message: str
    author: str
    harvested_at: datetime


class BasketOut(BaseModel):
    total: int
    items: list[BasketItemOut]
