from datetime import datetime

from sqlalchemy import DateTime, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class GardenPlant(Base):
    """话园：一句话种下的作物。

    message 是种下时写的那段话，成熟收获后才对外可见；
    species 由服务端随机分配，成熟前不随接口下发（惊喜感）。
    """

    __tablename__ = "garden_plants"

    id: Mapped[int] = mapped_column(primary_key=True)
    message: Mapped[str] = mapped_column(Text)
    author: Mapped[str] = mapped_column(String(24), default="")  # 昵称，可空
    species: Mapped[str] = mapped_column(String(20), index=True)
    client_key: Mapped[str] = mapped_column(String(64), default="", index=True)  # 种下者匿名标识（限流用）
    planted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=func.now(), index=True
    )
    harvested_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
