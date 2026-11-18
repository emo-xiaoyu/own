from datetime import date, datetime

from sqlalchemy import Date, DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class BlindboxDraw(Base):
    """一次抽卡里的一张牌。同一次四连抽共用一个 batch。"""

    __tablename__ = "blindbox_draws"

    id: Mapped[int] = mapped_column(primary_key=True)
    batch: Mapped[str] = mapped_column(String(40), index=True)
    sprite_id: Mapped[str] = mapped_column(String(40), index=True)
    rarity: Mapped[str] = mapped_column(String(10), index=True)
    # 匿名访客标识（前端 localStorage 生成的随机串），只用于限频，不做身份识别
    client_key: Mapped[str] = mapped_column(String(64), default="", index=True)
    draw_day: Mapped[date] = mapped_column(Date, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
