import uuid
from typing import List
from sqlalchemy import String, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from library_backend.database.models.base import Base
from library_backend.database.models.author import Author

class Book(Base):
    __tablename__ = "books"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    isbn: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    author_id: Mapped[str] = mapped_column(ForeignKey(Author.id), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    available: Mapped[int] = mapped_column(Integer, default=1)
    published_year: Mapped[int] = mapped_column(Integer)
    category: Mapped[str] = mapped_column(String(100), nullable=True)
    is_deleted: Mapped[bool] = mapped_column(default=False)

    author: Mapped["Author"] = relationship(back_populates="books")
    transactions: Mapped[List["Transaction"]] = relationship(back_populates="book")

    def __repr__(self) -> str:
        return f"Book(id={self.id!r}, title={self.title!r})"
