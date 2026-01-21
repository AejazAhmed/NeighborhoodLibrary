import pytest
from unittest.mock import MagicMock
from sqlalchemy.future import select
from library_backend.services.author_service import AuthorService
from library_backend.database.models.author import Author
from library_backend.stubs import authors_pb2, common_pb2
import grpc

class AbortError(BaseException):
    pass

@pytest.mark.asyncio
async def test_create_author_success(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = AuthorService(mock_factory)
    
    request = authors_pb2.CreateAuthorRequest(name="Test Author", biography="Bio", nationality="TestNation")
    context = mocker.Mock()
    
    response = await service.CreateAuthor(request, context)
    
    assert response.name == "Test Author"
    assert response.biography == "Bio"
    assert response.nationality == "TestNation"
    assert response.id is not None

@pytest.mark.asyncio
async def test_create_author_empty_name(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = AuthorService(mock_factory)
    
    request = authors_pb2.CreateAuthorRequest(name="", biography="Bio")
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.CreateAuthor(request, context)
    except AbortError:
        pass
        
    context.abort.assert_called_with(grpc.StatusCode.INVALID_ARGUMENT, "Author name cannot be empty")

@pytest.mark.asyncio
async def test_get_author_success(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = AuthorService(mock_factory)
    
    author = Author(name="Get Me", biography="Bio")
    db_session.add(author)
    await db_session.commit()
    
    request = common_pb2.IdRequest(id=author.id)
    context = mocker.Mock()
    
    response = await service.GetAuthor(request, context)
    
    assert response.name == "Get Me"
    assert response.id == author.id

@pytest.mark.asyncio
async def test_get_author_not_found(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = AuthorService(mock_factory)
    
    request = common_pb2.IdRequest(id="9999")
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.GetAuthor(request, context)
    except AbortError:
        pass
        
    context.abort.assert_called_with(grpc.StatusCode.NOT_FOUND, "Author not found")

@pytest.mark.asyncio
async def test_list_authors(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = AuthorService(mock_factory)
    
    author1 = Author(name="A1")
    author2 = Author(name="A2")
    db_session.add_all([author1, author2])
    await db_session.commit()
    
    request = authors_pb2.google_dot_protobuf_dot_empty__pb2.Empty()
    context = mocker.Mock()
    
    response = await service.ListAuthors(request, context)
    
    assert len(response.authors) >= 2
    names = [a.name for a in response.authors]
    assert "A1" in names
    assert "A2" in names
