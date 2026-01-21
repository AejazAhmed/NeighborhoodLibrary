import grpc
from sqlalchemy.future import select
from passlib.context import CryptContext
from google.protobuf.timestamp_pb2 import Timestamp

from library_backend.database.models.member import Member
from library_backend.database.models.enums import MemberRole
from library_backend.stubs import members_pb2, members_pb2_grpc, common_pb2
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
import logging

logger = logging.getLogger(__name__)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

class MemberService(members_pb2_grpc.MemberServiceServicer):
    def __init__(self, session_factory):
        self.session_factory = session_factory

    async def RegisterMember(self, request, context):
        logger.info(f"RegisterMember called with {request.name}")
        
        if not request.name.strip():
            context.abort(grpc.StatusCode.INVALID_ARGUMENT, "Name cannot be empty")
        if not request.email.strip():
            context.abort(grpc.StatusCode.INVALID_ARGUMENT, "Email cannot be empty")

        try:
            async with self.session_factory() as session:
                
                result = await session.execute(select(Member).where(Member.email == request.email))
                if result.scalar_one_or_none():
                    context.abort(grpc.StatusCode.ALREADY_EXISTS, "Email already registered")

                
                role_map = {
                    common_pb2.MEMBER: MemberRole.MEMBER,
                    common_pb2.LIBRARIAN: MemberRole.LIBRARIAN,
                    common_pb2.ADMIN: MemberRole.ADMIN
                }
                db_role = role_map.get(request.role, MemberRole.MEMBER)

                member = Member(
                    name=request.name,
                    email=request.email,
                    role=db_role
                )
                session.add(member)
                await session.commit()
                await session.refresh(member)
                
                ts = Timestamp()
                ts.FromDatetime(member.membership_date)
                
                return members_pb2.Member(
                    id=member.id,
                    name=member.name,
                    email=member.email,
                    role=request.role,
                    membership_date=ts
                )
        except IntegrityError:
            context.abort(grpc.StatusCode.ALREADY_EXISTS, "Email already registered")
        except SQLAlchemyError as e:
            logger.error(f"Database error in RegisterMember: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in RegisterMember: {e}")
            import traceback
            traceback.print_exc()
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def GetMember(self, request, context):
        logger.info(f"GetMember called with id={request.id}")
        try:
            async with self.session_factory() as session:
                result = await session.execute(select(Member).where(Member.id == request.id))
                member = result.scalar_one_or_none()
                
                if not member:
                    context.abort(grpc.StatusCode.NOT_FOUND, "Member not found")
                
                ts = Timestamp()
                if member.membership_date:
                    ts.FromDatetime(member.membership_date)
                
                role_map = {
                    MemberRole.MEMBER: common_pb2.MEMBER,
                    MemberRole.LIBRARIAN: common_pb2.LIBRARIAN,
                    MemberRole.ADMIN: common_pb2.ADMIN
                }
                proto_role = role_map.get(member.role, common_pb2.MEMBER)

                resp = members_pb2.Member(
                    id=member.id,
                    name=member.name,
                    email=member.email,
                    role=proto_role,
                    membership_date=ts
                )
                return resp
        except SQLAlchemyError as e:
            logger.error(f"Database error in GetMember: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in GetMember: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def UpdateMember(self, request, context):
        logger.info(f"UpdateMember called with id={request.id}")
        
        if not request.name.strip():
            context.abort(grpc.StatusCode.INVALID_ARGUMENT, "Name cannot be empty")
        # Email update validation if needed, assume allowed for now but must not be empty if provided
        if not request.email.strip():
             context.abort(grpc.StatusCode.INVALID_ARGUMENT, "Email cannot be empty")

        try:
            async with self.session_factory() as session:
                    result = await session.execute(select(Member).where(Member.id == request.id))
                    member = result.scalar_one_or_none()
                    
                    if not member:
                        context.abort(grpc.StatusCode.NOT_FOUND, "Member not found")

                    member.name = request.name
                    member.email = request.email
                    
                    role_map = {
                        common_pb2.MEMBER: MemberRole.MEMBER,
                        common_pb2.LIBRARIAN: MemberRole.LIBRARIAN,
                        common_pb2.ADMIN: MemberRole.ADMIN
                    }
                    member.role = role_map.get(request.role, MemberRole.MEMBER)
                    
                    await session.commit()
                    await session.refresh(member)
                    
                    ts = Timestamp()
                    ts.FromDatetime(member.membership_date)
                    
                    return members_pb2.Member(
                        id=member.id,
                        name=member.name,
                        email=member.email,
                        role=request.role,
                        membership_date=ts
                    )
        except IntegrityError:
            context.abort(grpc.StatusCode.ALREADY_EXISTS, "Email already registered")
        except SQLAlchemyError as e:
            logger.error(f"Database error in UpdateMember: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in UpdateMember: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def DeleteMember(self, request, context):
        logger.info(f"DeleteMember called with id={request.id}")
        try:
            async with self.session_factory() as session:
                    result = await session.execute(select(Member).where(Member.id == request.id))
                    member = result.scalar_one_or_none()
                    
                    if not member:
                        context.abort(grpc.StatusCode.NOT_FOUND, "Member not found")
                    
                    await session.delete(member)
                    await session.commit()
                    
                    return common_pb2.google_dot_protobuf_dot_empty__pb2.Empty()
        except SQLAlchemyError as e:
            logger.error(f"Database error in DeleteMember: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in DeleteMember: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def ListMembers(self, request, context):
        logger.info("ListMembers called")
        try:
            async with self.session_factory() as session:
                    result = await session.execute(select(Member))
                    members = result.scalars().all()
                    
                    role_map = {
                        MemberRole.MEMBER: common_pb2.MEMBER,
                        MemberRole.LIBRARIAN: common_pb2.LIBRARIAN,
                        MemberRole.ADMIN: common_pb2.ADMIN
                    }

                    member_protos = []
                    for m in members:
                        ts = Timestamp()
                        ts.FromDatetime(m.membership_date)
                        member_protos.append(members_pb2.Member(
                            id=m.id,
                            name=m.name,
                            email=m.email,
                            role=role_map.get(m.role, common_pb2.MEMBER),
                            membership_date=ts
                        ))
                    
                    return members_pb2.MemberList(members=member_protos)
        except SQLAlchemyError as e:
            logger.error(f"Database error in ListMembers: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in ListMembers: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))
