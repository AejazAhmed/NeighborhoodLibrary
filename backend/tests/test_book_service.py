import pytest
from library_backend.services.book_service import BookService
from library_backend.database.models.author import Author
from library_backend.database.models.book import Book
from library_backend.stubs import books_pb2
from sqlalchemy.future import select

class MockContext:
    def abort(self, code, details):
        raise Exception(f"Aborted with {code}: {details}")

@pytest.mark.asyncio
async def test_create_book(db_session):
    # Setup Author
    author = Author(name="Test Author", biography="Bio", nationality="US")
    db_session.add(author)
    await db_session.commit()
    await db_session.refresh(author)

    service = BookService(lambda: db_session)
    request = books_pb2.CreateBookRequest(
        title="Test Book",
        isbn="1234567890",
        author_id=author.id,
        quantity=10,
        published_year=2023
    )
    
    response = await service.CreateBook(request, MockContext())
    
    assert response.title == "Test Book"
    assert response.quantity == 10
    assert response.available == 10

    # Verify in DB
    result = await db_session.execute(select(Book).where(Book.isbn == "1234567890"))
    book = result.scalar_one()
    assert book.title == "Test Book"

@pytest.mark.asyncio
async def test_update_stock(db_session):
    # Setup Author and Book
    author = Author(name="Test Author 2", biography="Bio", nationality="UK")
    db_session.add(author)
    await db_session.commit()
    await db_session.refresh(author)

    book = Book(
        title="Old Stock Book",
        isbn="0987654321",
        author_id=author.id,
        quantity=5,
        available=5,
        published_year=2022
    )
    db_session.add(book)
    await db_session.commit()
    await db_session.refresh(book)

    service = BookService(lambda: db_session)
    # Update to 20
    request = books_pb2.UpdateStockRequest(
        id=book.id,
        quantity=20,
        available=15 # Some rented out maybe
    )

    response = await service.UpdateStock(request, MockContext())
    
    assert response.quantity == 20
    assert response.available == 15

    # Verify in DB
    await db_session.refresh(book)
    assert book.quantity == 20
    assert book.available == 15
