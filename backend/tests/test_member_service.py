import pytest
from unittest.mock import MagicMock
from sqlalchemy.future import select
from library_backend.services.member_service import MemberService
from library_backend.database.models.member import Member
from library_backend.database.models.enums import MemberRole
from library_backend.stubs import members_pb2, common_pb2
import grpc

class AbortError(BaseException):
    pass

@pytest.mark.asyncio
async def test_register_member_success(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = MemberService(mock_factory)
    
    # Use unique email to avoid collision with other tests if DB persists
    request = members_pb2.RegisterMemberRequest(name="Test Member", email="unique_test_reg@example.com", role=common_pb2.MEMBER)
    context = mocker.Mock()
    
    response = await service.RegisterMember(request, context)
    
    assert response is not None
    assert response.name == "Test Member"
    assert response.email == "unique_test_reg@example.com"
    assert response.role == common_pb2.MEMBER

@pytest.mark.asyncio
async def test_register_member_duplicate_email(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = MemberService(mock_factory)
    
    # Existing member
    member = Member(name="Existing", email="dup_unique@example.com", role=MemberRole.MEMBER)
    db_session.add(member)
    await db_session.commit()
    
    request = members_pb2.RegisterMemberRequest(name="New", email="dup_unique@example.com", role=common_pb2.MEMBER)
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.RegisterMember(request, context)
    except AbortError:
        pass
        
    context.abort.assert_called_with(grpc.StatusCode.ALREADY_EXISTS, "Email already registered")

@pytest.mark.asyncio
async def test_register_member_empty_name(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = MemberService(mock_factory)
    
    request = members_pb2.RegisterMemberRequest(name="", email="test@example.com")
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.RegisterMember(request, context)
    except AbortError:
        pass
        
    context.abort.assert_called_with(grpc.StatusCode.INVALID_ARGUMENT, "Name cannot be empty")

@pytest.mark.asyncio
async def test_get_member_not_found(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = MemberService(mock_factory)
    
    request = common_pb2.IdRequest(id="9999")
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.GetMember(request, context)
    except AbortError:
        pass
        
    context.abort.assert_called_with(grpc.StatusCode.NOT_FOUND, "Member not found")

@pytest.mark.asyncio
async def test_update_member_success(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = MemberService(mock_factory)
    
    member = Member(name="Old Name", email="old@example.com", role=MemberRole.MEMBER)
    db_session.add(member)
    await db_session.commit()
    
    request = members_pb2.UpdateMemberRequest(id=member.id, name="New Name", email="old@example.com", role=common_pb2.LIBRARIAN)
    context = mocker.Mock()
    
    resp = await service.UpdateMember(request, context)
    
    assert resp.name == "New Name"
    assert resp.role == common_pb2.LIBRARIAN

@pytest.mark.asyncio
async def test_delete_member_not_found(db_session, mocker):
    mock_factory = mocker.MagicMock()
    mock_factory.return_value.__aenter__.return_value = db_session
    mock_factory.return_value.__aexit__.return_value = None
    service = MemberService(mock_factory)
    
    request = common_pb2.IdRequest(id="9999")
    context = mocker.Mock()
    context.abort.side_effect = AbortError()
    
    try:
        await service.DeleteMember(request, context)
    except AbortError:
        pass
        
    context.abort.assert_called_with(grpc.StatusCode.NOT_FOUND, "Member not found")
