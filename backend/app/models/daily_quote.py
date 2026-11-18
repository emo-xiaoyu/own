from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class DailyQuote(Base):
    """每日名言：每天最多 5 条，集满后刷新只轮换指针不再新增。"""

    __tablename__ = "daily_quotes"
    __table_args__ = (UniqueConstraint("date", "seq", name="uq_daily_quote_seq"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    date: Mapped[date] = mapped_column(Date, index=True)
    seq: Mapped[int] = mapped_column()  # 当日序号 1..5
    content: Mapped[str] = mapped_column(Text)
    source: Mapped[str] = mapped_column(String(200), default="")  # 出处（作者/书名），可空
    from_ai: Mapped[bool] = mapped_column(Boolean, default=False)  # 大模型生成 / 内置语料兜底
    is_current: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
