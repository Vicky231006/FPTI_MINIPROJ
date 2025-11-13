from datetime import datetime, date
from typing import Optional
from uuid import UUID, uuid4

from sqlmodel import SQLModel, Field, JSON, Column


class User(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    name: str
    email: Optional[str] = None
    monthly_income: Optional[float] = None
    income_cadence: Optional[str] = "monthly"
    savings_goal_pct: Optional[int] = 20
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Transaction(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="user.id")
    date: date
    amount: float
    merchant: Optional[str] = None
    raw: Optional[str] = None
    category: Optional[str] = None
    import_source: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Budget(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="user.id")
    period: str  # YYYY-MM
    data: dict = Field(sa_column=Column(JSON))
    accepted: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Alert(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: UUID = Field(foreign_key="user.id")
    type: str
    message: str
    metadata: Optional[dict] = Field(sa_column=Column(JSON), default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)
