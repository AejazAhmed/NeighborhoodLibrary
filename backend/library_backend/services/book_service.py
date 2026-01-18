import grpc
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from google.protobuf.empty_pb2 import Empty

from library_backend.database.models.book import Book
from library_backend.database.models.author import Author
from library_backend.stubs import books_pb2, books_pb2_grpc, authors_pb2, common_pb2

class BookService(books_pb2_grpc.BookServiceServicer):
    def __init__(self, session_factory):
        self.session_factory = session_factory

    async def CreateBook(self, request, context):
        async with self.session_factory() as session:
            # Verify author exists
            result = await session.execute(select(Author).where(Author.id == request.author_id))
            author = result.scalar_one_or_none()
            if not author:
                context.abort(grpc.StatusCode.NOT_FOUND, "Author not found")

            book = Book(
                title=request.title,
                isbn=request.isbn,
                author_id=request.author_id,
                quantity=request.quantity,
                available=request.quantity,
                published_year=request.published_year
            )
            session.add(book)
            await session.commit()
            await session.refresh(book)
            
            return books_pb2.Book(
                id=book.id,
                title=book.title,
                isbn=book.isbn,
                author_id=book.author_id,
                quantity=book.quantity,
                available=book.available,
                published_year=book.published_year
            )

    async def GetBook(self, request, context):
        async with self.session_factory() as session:
            result = await session.execute(
                select(Book).options(selectinload(Book.author)).where(Book.id == request.id)
            )
            book = result.scalar_one_or_none()
            
            if not book:
                context.abort(grpc.StatusCode.NOT_FOUND, "Book not found")
            
            return books_pb2.Book(
                id=book.id,
                title=book.title,
                isbn=book.isbn,
                author_id=book.author_id,
                quantity=book.quantity,
                available=book.available,
                published_year=book.published_year,
                author=authors_pb2.Author(
                    id=book.author.id,
                    name=book.author.name,
                    biography=book.author.biography,
                    nationality=book.author.nationality
                )
            )

    async def ListBooks(self, request, context):
        async with self.session_factory() as session:
            result = await session.execute(select(Book).options(selectinload(Book.author)))
            books = result.scalars().all()
            
            return books_pb2.BookList(
                books=[
                    books_pb2.Book(
                        id=b.id,
                        title=b.title,
                        isbn=b.isbn,
                        author_id=b.author_id,
                        quantity=b.quantity,
                        available=b.available,
                        published_year=b.published_year,
                        author=authors_pb2.Author(
                            id=b.author.id,
                            name=b.author.name,
                            biography=b.author.biography or "",
                            nationality=b.author.nationality or ""
                        ) if b.author else None
                    ) for b in books
                ]
            )

    async def UpdateStock(self, request, context):
        async with self.session_factory() as session:
            result = await session.execute(select(Book).where(Book.id == request.id))
            book = result.scalar_one_or_none()
            
            if not book:
                context.abort(grpc.StatusCode.NOT_FOUND, "Book not found")
            
            # This is a simplified update, in production you might want specifically to update stock
            book.quantity = request.quantity
            book.available = request.available
            
            await session.commit()
            await session.refresh(book)
            
            return books_pb2.Book(
                id=book.id,
                title=book.title,
                isbn=book.isbn,
                author_id=book.author_id,
                quantity=book.quantity,
                available=book.available,
                published_year=book.published_year
            )
