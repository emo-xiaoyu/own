from datetime import date

from pydantic import BaseModel


class QuoteOut(BaseModel):
    date: date
    content: str
    source: str
    seq: int  # 当前展示的是今日第几条（1..max_per_day）
    total: int  # 今日已生成条数
    max_per_day: int
    cycling: bool  # 已集满 5 条，刷新进入轮换
    from_ai: bool  # 这条是否由大模型生成（False = 内置语料兜底）
