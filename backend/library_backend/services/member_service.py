import grpc
from sqlalchemy.future import select
from passlib.context import CryptContext
from google.protobuf.timestamp_pb2 import Timestamp

from library_backend.database.models.member import Member
from library_backend.database.models.enums import MemberRole
from library_backend.stubs import members_pb2, members_pb2_grpc, common_pb2

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

class MemberService(members_pb2_grpc.MemberServiceServicer):
    def __init__(self, session_factory):
        self.session_factory = session_factory

    async def RegisterMember(self, request, context):
        print(f"DEBUG: RegisterMember called with {request.name}", flush=True)
        print(f"DEBUG: Timestamp class: {Timestamp}", flush=True)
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
        except Exception as e:
            import traceback
            traceback.print_exc()
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def GetMember(self, request, context):
        import logging
        logging.error(f"DEBUG: GetMember called with id={request.id}")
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
            logging.error(f"DEBUG: Returning response: {resp}")
            return resp

                
    async def UpdateMember(self, request, context):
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
        except Exception as e:
            import traceback
            traceback.print_exc()
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def DeleteMember(self, request, context):
        try:
            async with self.session_factory() as session:
                result = await session.execute(select(Member).where(Member.id == request.id))
                member = result.scalar_one_or_none()
                
                if not member:
                    context.abort(grpc.StatusCode.NOT_FOUND, "Member not found")
                
                await session.delete(member)
                await session.commit()
                
                return common_pb2.google_dot_protobuf_dot_empty__pb2.Empty()
        except Exception as e:
            import traceback
            traceback.print_exc()
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def ListMembers(self, request, context):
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
        except Exception as e:
            import traceback
            traceback.print_exc()
            context.abort(grpc.StatusCode.UNKNOWN, str(e))
