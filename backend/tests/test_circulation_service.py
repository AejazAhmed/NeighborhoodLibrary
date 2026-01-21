import pytest
from unittest.mock import MagicMock
from datetime import datetime, timedelta
from sqlalchemy.future import select

from library_backend.services.circulation_service import CirculationService
from library_backend.database.models.book import Book
from library_backend.database.models.author import Author
from library_backend.database.models.member import Member
from library_backend.database.models.transaction import Transaction
from library_backend.database.models.enums import MemberRole, TransactionStatus
from library_backend.stubs import circulation_pb2, common_pb2
import grpc

class AbortError(BaseException):
    pass


@pytest.mark.asyncio
async def test_issue_book_success(db_session, mocker):
    # Create a mock session factory that returns the existing db_session
    # and does NOT close it when used as a context manager.
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None

    service = CirculationService(mock_factory)
    
    # Mock data
    author = Author(name="Test Author", biography="Bio")
    db_session.add(author)
    await db_session.flush()

    book = Book(title="Test Book", isbn="123", author_id=author.id, quantity=5, available=5, published_year=2021)
    member = Member(name="Test Member", email="test@example.com", role=MemberRole.MEMBER)
    db_session.add(book)
    db_session.add(member)
    await db_session.commit()
    
    request = circulation_pb2.IssueBookRequest(book_id=book.id, member_id=member.id, days=7)
    context = mocker.Mock()
    
    # Execute
    response = await service.IssueBook(request, context)
    
    # Verify
    assert response.book_id == book.id
    assert response.member_id == member.id
    assert response.status == common_pb2.ISSUED
    
    # Check DB
    result = await db_session.execute(select(Book).where(Book.id == book.id))
    updated_book = result.scalar_one()
    assert updated_book.available == 4

@pytest.mark.asyncio
async def test_issue_book_not_available(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    
    service = CirculationService(mock_factory)
    author = Author(name="Test Author 2", biography="Bio")
    db_session.add(author)
    await db_session.flush()
    book = Book(title="Unavailable Book", isbn="456", author_id=author.id, quantity=1, available=0, published_year=2021)
    member = Member(name="Test Member 2", email="test2@example.com", role=MemberRole.MEMBER)
    db_session.add(book)
    db_session.add(member)
    await db_session.commit()
    
    request = circulation_pb2.IssueBookRequest(book_id=book.id, member_id=member.id, days=7)
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.IssueBook(request, context)
    except AbortError:
        pass
        
    context.abort.assert_called_with(grpc.StatusCode.FAILED_PRECONDITION, "Book not available")

@pytest.mark.asyncio
async def test_return_book_success(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    
    service = CirculationService(mock_factory)
    author = Author(name="Test Author 3", biography="Bio")
    db_session.add(author)
    await db_session.flush()
    book = Book(title="Return Book", isbn="789", author_id=author.id, quantity=5, available=4, published_year=2021)
    member = Member(name="Test Member 3", email="test3@example.com", role=MemberRole.MEMBER)
    db_session.add(book)
    db_session.add(member)
    await db_session.commit()
    
    tx = Transaction(book_id=book.id, member_id=member.id, due_date=datetime.utcnow() + timedelta(days=7), status=TransactionStatus.ISSUED, issue_date=datetime.utcnow())
    db_session.add(tx)
    await db_session.commit()
    
    request = circulation_pb2.ReturnBookRequest(transaction_id=tx.id)
    context = mocker.Mock()
    
    response = await service.ReturnBook(request, context)
    
    assert response.status == common_pb2.RETURNED
    assert response.return_date is not None
    
    result = await db_session.execute(select(Book).where(Book.id == book.id))
    updated_book = result.scalar_one()
    assert updated_book.available == 5

@pytest.mark.asyncio
async def test_return_book_overdue_fine(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    
    service = CirculationService(mock_factory)
    author = Author(name="Test Author 4", biography="Bio")
    db_session.add(author)
    await db_session.flush()
    book = Book(title="Overdue Book", isbn="999", author_id=author.id, quantity=5, available=4, published_year=2021)
    member = Member(name="Test Member 4", email="test4@example.com", role=MemberRole.MEMBER)
    db_session.add(book)
    db_session.add(member)
    await db_session.commit()
    
    due_date = datetime.utcnow() - timedelta(days=2) # Due 2 days ago
    tx = Transaction(book_id=book.id, member_id=member.id, due_date=due_date, status=TransactionStatus.ISSUED, issue_date=datetime.utcnow() - timedelta(days=10))
    db_session.add(tx)
    await db_session.commit()
    
    request = circulation_pb2.ReturnBookRequest(transaction_id=tx.id)
    context = mocker.Mock()
    
    response = await service.ReturnBook(request, context)
    
    assert response.fine > 0
    assert response.status == common_pb2.RETURNED

@pytest.mark.asyncio
async def test_issue_book_member_not_found(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    
    service = CirculationService(mock_factory)
    
    # Valid book
    author = Author(name="Author", biography="Bio")
    db_session.add(author)
    await db_session.flush()
    book = Book(title="Book", isbn="111", author_id=author.id, quantity=1, available=1, published_year=2021)
    db_session.add(book)
    await db_session.commit()
    
    request = circulation_pb2.IssueBookRequest(book_id=book.id, member_id="9999", days=7)
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.IssueBook(request, context)
    except AbortError:
        pass

    context.abort.assert_called_with(grpc.StatusCode.NOT_FOUND, "Member not found")

@pytest.mark.asyncio
async def test_issue_book_book_not_found(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    
    service = CirculationService(mock_factory)
    
    request = circulation_pb2.IssueBookRequest(book_id="9999", member_id="1", days=7)
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.IssueBook(request, context)
    except AbortError:
        pass

    # Based on implementation: if not book or available <= 0 -> Book not available
    context.abort.assert_called_with(grpc.StatusCode.FAILED_PRECONDITION, "Book not available")

@pytest.mark.asyncio
async def test_issue_book_member_has_overdue(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = CirculationService(mock_factory)
    
    author = Author(name="Auth", biography="Bio")
    db_session.add(author)
    await db_session.flush()
    book1 = Book(title="B1", isbn="1", author_id=author.id, quantity=5, available=5, published_year=2020)
    book2 = Book(title="B2", isbn="2", author_id=author.id, quantity=5, available=5, published_year=2020)
    member = Member(name="Mem", email="mem@ex.com", role=MemberRole.MEMBER)
    db_session.add_all([book1, book2, member])
    await db_session.commit()
    
    # Create OVERDUE transaction
    overdue_tx = Transaction(book_id=book1.id, member_id=member.id, 
                             status=TransactionStatus.ISSUED,
                             issue_date=datetime.utcnow() - timedelta(days=20),
                             due_date=datetime.utcnow() - timedelta(days=5)) # Overdue by 5 days
    db_session.add(overdue_tx)
    await db_session.commit()
    
    request = circulation_pb2.IssueBookRequest(book_id=book2.id, member_id=member.id, days=7)
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.IssueBook(request, context)
    except AbortError:
        pass

    context.abort.assert_called_with(grpc.StatusCode.FAILED_PRECONDITION, "Member has overdue books. Cannot issue new book.")

@pytest.mark.asyncio
async def test_issue_book_invalid_days(db_session, mocker):
    service = CirculationService(lambda: db_session)
    
    request = circulation_pb2.IssueBookRequest(book_id="1", member_id="1", days=-1)
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.IssueBook(request, context)
    except AbortError:
        pass

    context.abort.assert_called_with(grpc.StatusCode.INVALID_ARGUMENT, "Issue duration (days) must be positive")

@pytest.mark.asyncio
async def test_return_book_transaction_not_found(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = CirculationService(mock_factory)
    
    request = circulation_pb2.ReturnBookRequest(transaction_id="9999")
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.ReturnBook(request, context)
    except AbortError:
        pass

    context.abort.assert_called_with(grpc.StatusCode.NOT_FOUND, "Active transaction not found")

@pytest.mark.asyncio
async def test_return_book_already_returned(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = CirculationService(mock_factory)

    author = Author(name="Auth", biography="Bio")
    db_session.add(author)
    await db_session.flush()
    book = Book(title="B", isbn="unique_isbn_999", author_id=author.id, quantity=1, available=1, published_year=2020)
    member = Member(name="M", email="m@e2.com", role=MemberRole.MEMBER)
    db_session.add_all([book, member])
    await db_session.commit()

    tx = Transaction(book_id=book.id, member_id=member.id, status=TransactionStatus.RETURNED, 
                     issue_date=datetime.utcnow(), due_date=datetime.utcnow(), return_date=datetime.utcnow())
    db_session.add(tx)
    await db_session.commit()
    
    request = circulation_pb2.ReturnBookRequest(transaction_id=tx.id)
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.ReturnBook(request, context)
    except AbortError:
        pass

    context.abort.assert_called_with(grpc.StatusCode.NOT_FOUND, "Active transaction not found")
