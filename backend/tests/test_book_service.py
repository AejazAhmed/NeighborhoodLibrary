import pytest
from unittest.mock import MagicMock
from sqlalchemy.future import select
from library_backend.services.book_service import BookService
from library_backend.database.models.book import Book
from library_backend.database.models.author import Author
from library_backend.stubs import books_pb2, common_pb2
import grpc

# Mock the AbortError for testing context.abort
class AbortError(BaseException):
    pass

@pytest.mark.asyncio
async def test_create_book_success(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    
    service = BookService(mock_factory)
    
    # Setup Author
    author = Author(name="Test Author", biography="Bio", nationality="Test")
    db_session.add(author)
    await db_session.commit()
    
    request = books_pb2.CreateBookRequest(
        title="New Book", 
        isbn="12345", 
        author_id=author.id, 
        quantity=5, 
        published_year=2022,
        category="Fiction"
    )
    context = mocker.Mock()
    
    response = await service.CreateBook(request, context)
    
    assert response.title == "New Book"
    assert response.isbn == "12345"
    assert response.available == 5 # Initial available should equal quantity

@pytest.mark.asyncio
async def test_create_book_author_not_found(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    
    service = BookService(mock_factory)
    
    request = books_pb2.CreateBookRequest(title="Val", isbn="1", author_id="999", quantity=1)
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.CreateBook(request, context)
    except AbortError:
        pass
        
    context.abort.assert_called_with(grpc.StatusCode.NOT_FOUND, "Author not found")

@pytest.mark.asyncio
async def test_create_book_empty_title_validation(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = BookService(mock_factory)
    
    # Need generic author
    author = Author(name="A")
    db_session.add(author)
    await db_session.commit()

    request = books_pb2.CreateBookRequest(title="", isbn="123", author_id=author.id, quantity=1)
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.CreateBook(request, context)
    except AbortError:
        pass
    
    # Note: BookService validation checks 'if not book.title'. 
    # CreateBookRequest uses empty string default.
    context.abort.assert_called_with(grpc.StatusCode.INVALID_ARGUMENT, "Title cannot be empty")

@pytest.mark.asyncio
async def test_get_book_not_found(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = BookService(mock_factory)
    
    request = common_pb2.IdRequest(id="9999")
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.GetBook(request, context)
    except AbortError:
        pass
        
    context.abort.assert_called_with(grpc.StatusCode.NOT_FOUND, "Book not found")

@pytest.mark.asyncio
async def test_update_book_stock(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = BookService(mock_factory)
    
    author = Author(name="A")
    db_session.add(author)
    await db_session.commit()
    book = Book(title="B", isbn="Unique_Stock", author_id=author.id, quantity=10, available=5, published_year=2020)
    db_session.add(book)
    await db_session.commit()
    
    # Update quantity to 15. Diff is +5. Available should become 5 + 5 = 10.
    request = books_pb2.UpdateBookRequest(id=book.id, quantity=15)
    context = mocker.Mock()
    
    resp = await service.UpdateBook(request, context)
    assert resp.quantity == 15
    assert resp.available == 10

@pytest.mark.asyncio
async def test_delete_book(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = BookService(mock_factory)
    
    author = Author(name="A")
    db_session.add(author)
    await db_session.commit()
    # Provide published_year to avoid NOT NULL constraint error
    book = Book(title="Del", isbn="D_Unique", author_id=author.id, published_year=2021)
    db_session.add(book)
    await db_session.commit()
    
    request = common_pb2.IdRequest(id=book.id)
    context = mocker.Mock()
    
    await service.DeleteBook(request, context)
    
    # verify soft delete
    result = await db_session.execute(select(Book).where(Book.id == book.id))
    b = result.scalar_one()
    assert b.is_deleted is True

@pytest.mark.asyncio
async def test_delete_book_not_found(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = BookService(mock_factory)
    
    request = common_pb2.IdRequest(id="999")
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.DeleteBook(request, context)
    except AbortError:
        pass
    
    context.abort.assert_called_with(grpc.StatusCode.NOT_FOUND, "Book not found")
