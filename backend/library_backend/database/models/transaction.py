import uuid
from datetime import datetime
from typing import Optional
from sqlalchemy import String, ForeignKey, DateTime, Enum, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship
from library_backend.database.models.base import Base
from library_backend.database.models.enums import TransactionStatus
from library_backend.database.models.book import Book
from library_backend.database.models.member import Member

class Transaction(Base):
    __tablename__ = "transactions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    book_id: Mapped[str] = mapped_column(ForeignKey(Book.id), nullable=False)
    member_id: Mapped[str] = mapped_column(ForeignKey(Member.id), nullable=False)
    issue_date: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    due_date: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    return_date: Mapped[Optional[datetime]] = mapped_column(DateTime)
    status: Mapped[TransactionStatus] = mapped_column(Enum(TransactionStatus), default=TransactionStatus.ISSUED)
    fine: Mapped[float] = mapped_column(Float, default=0.0)

    book: Mapped["Book"] = relationship(back_populates="transactions")
    member: Mapped["Member"] = relationship(back_populates="transactions")

    def __repr__(self) -> str:
        return f"Transaction(id={self.id!r}, status={self.status!r})"
