import grpc
import logging
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from google.protobuf.empty_pb2 import Empty
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from library_backend.database.models.book import Book
from library_backend.database.models.author import Author
from library_backend.stubs import books_pb2, books_pb2_grpc, authors_pb2, common_pb2

logger = logging.getLogger(__name__)

class BookService(books_pb2_grpc.BookServiceServicer):
    def __init__(self, session_factory):
        self.session_factory = session_factory

    async def CreateBook(self, request, context):
        logger.info(f"CreateBook called with title={request.title} author_id={request.author_id}")
        try:
            async with self.session_factory() as session:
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
                    published_year=request.published_year,
                    category=request.category
                )
                
                if not book.title:
                    context.abort(grpc.StatusCode.INVALID_ARGUMENT, "Title cannot be empty")
                if not book.isbn:
                    context.abort(grpc.StatusCode.INVALID_ARGUMENT, "ISBN cannot be empty")
                session.add(book)
                await session.commit()
                await session.refresh(book)
                
                logger.info(f"Book created successfully. ID: {book.id}")
                return books_pb2.Book(
                    id=book.id,
                    title=book.title,
                    isbn=book.isbn,
                    author_id=book.author_id,
                    quantity=book.quantity,
                    available=book.available,
                    published_year=book.published_year,
                    category=book.category or "",
                    author=authors_pb2.Author(
                        id=author.id,
                        name=author.name,
                        biography=author.biography or "",
                        nationality=author.nationality or ""
                    )
                )
        except IntegrityError:
            context.abort(grpc.StatusCode.ALREADY_EXISTS, "Book with this ISBN likely already exists")
        except SQLAlchemyError as e:
            logger.error(f"Database error in CreateBook: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in CreateBook: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def GetBook(self, request, context):
        logger.info(f"GetBook called with id={request.id}")
        try:
            async with self.session_factory() as session:
                result = await session.execute(
                    select(Book).options(selectinload(Book.author)).where(Book.id == request.id, Book.is_deleted == False)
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
                    category=book.category or "",
                    author=authors_pb2.Author(
                        id=book.author.id,
                        name=book.author.name,
                        biography=book.author.biography,
                        nationality=book.author.nationality
                    )
                )
        except SQLAlchemyError as e:
            logger.error(f"Database error in GetBook: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in GetBook: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def ListBooks(self, request, context):
        logger.info("ListBooks called")
        try:
            async with self.session_factory() as session:
                result = await session.execute(
                    select(Book).options(selectinload(Book.author)).where(Book.is_deleted == False)
                )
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
                            category=b.category or "",
                            author=authors_pb2.Author(
                                id=b.author.id,
                                name=b.author.name,
                                biography=b.author.biography or "",
                                nationality=b.author.nationality or ""
                            ) if b.author else None
                        ) for b in books
                    ]
                )
        except SQLAlchemyError as e:
            logger.error(f"Database error in ListBooks: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in ListBooks: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def UpdateBook(self, request, context):
        logger.info(f"UpdateBook called with ID: {request.id}")
        try:
            async with self.session_factory() as session:
                result = await session.execute(
                    select(Book).options(selectinload(Book.author)).where(Book.id == request.id, Book.is_deleted == False)
                )
                book = result.scalar_one_or_none()
                
                if not book:
                    logger.warning(f"Book not found for update: {request.id}")
                    context.abort(grpc.StatusCode.NOT_FOUND, "Book not found")
                
                if request.title:
                    book.title = request.title
                if request.isbn:
                    book.isbn = request.isbn
                if request.quantity >= 0: 
                    diff = request.quantity - book.quantity
                    book.quantity = request.quantity
                    book.available += diff
                if request.published_year:
                    book.published_year = request.published_year
                if request.category:
                    book.category = request.category
                
                if request.author_id and request.author_id != book.author_id:
                    auth_res = await session.execute(select(Author).where(Author.id == request.author_id))
                    new_author = auth_res.scalar_one_or_none()
                    if not new_author:
                        context.abort(grpc.StatusCode.NOT_FOUND, "New author not found")
                    book.author_id = request.author_id

                await session.commit()
                await session.refresh(book)

                logger.info(f"Book updated successfully. ID: {book.id}")
                
                return books_pb2.Book(
                    id=book.id,
                    title=book.title,
                    isbn=book.isbn,
                    author_id=book.author_id,
                    quantity=book.quantity,
                    available=book.available,
                    published_year=book.published_year,
                    category=book.category or "",
                    author=authors_pb2.Author(
                        id=book.author.id,
                        name=book.author.name,
                        biography=book.author.biography or "",
                        nationality=book.author.nationality or ""
                    ) if book.author else None
                )
        except IntegrityError:
            context.abort(grpc.StatusCode.ALREADY_EXISTS, "Book with this ISBN likely already exists")
        except SQLAlchemyError as e:
            logger.error(f"Database error in UpdateBook: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in UpdateBook: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def DeleteBook(self, request, context):
        logger.info(f"DeleteBook called with id={request.id}")
        try:
            async with self.session_factory() as session:
                result = await session.execute(select(Book).where(Book.id == request.id))
                book = result.scalar_one_or_none()
                
                if not book or book.is_deleted:
                    logger.warning(f"Book not found for deletion: {request.id}")
                    context.abort(grpc.StatusCode.NOT_FOUND, "Book not found")

                book.is_deleted = True
                await session.commit()
                logger.info(f"Book deleted successfully. ID: {request.id}")
                return Empty()
        except SQLAlchemyError as e:
            logger.error(f"Database error in DeleteBook: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in DeleteBook: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def UpdateStock(self, request, context):
        logger.info(f"UpdateStock called with ID: {request.id}")
        try:
            async with self.session_factory() as session:
                result = await session.execute(select(Book).where(Book.id == request.id))
                book = result.scalar_one_or_none()
                
                if not book:
                    logger.warning(f"Book not found for stock update: {request.id}")
                    context.abort(grpc.StatusCode.NOT_FOUND, "Book not found")
                
                logger.info(f"Returning book stock info. ID: {book.id}")
                return books_pb2.Book(
                    id=book.id,
                    title=book.title,
                    isbn=book.isbn,
                    author_id=book.author_id,
                    quantity=book.quantity,
                    available=book.available,
                    published_year=book.published_year
                )
        except SQLAlchemyError as e:
            logger.error(f"Database error in UpdateStock: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in UpdateStock: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))
