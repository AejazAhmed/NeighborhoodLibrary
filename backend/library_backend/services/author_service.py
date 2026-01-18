import grpc
import uuid
from sqlalchemy.future import select
from sqlalchemy.ext.asyncio import AsyncSession
from google.protobuf.empty_pb2 import Empty

from library_backend.database.models.author import Author
from library_backend.stubs import authors_pb2, authors_pb2_grpc, common_pb2

class AuthorService(authors_pb2_grpc.AuthorServiceServicer):
    def __init__(self, session_factory):
        self.session_factory = session_factory

    async def CreateAuthor(self, request, context):
        async with self.session_factory() as session:
            author = Author(
                name=request.name,
                biography=request.biography,
                nationality=request.nationality
            )
            session.add(author)
            await session.commit()
            await session.refresh(author)
            
            return authors_pb2.Author(
                id=author.id,
                name=author.name,
                biography=author.biography,
                nationality=author.nationality
            )

    async def GetAuthor(self, request, context):
        async with self.session_factory() as session:
            result = await session.execute(select(Author).where(Author.id == request.id))
            author = result.scalar_one_or_none()
            
            if not author:
                context.abort(grpc.StatusCode.NOT_FOUND, "Author not found")
            
            return authors_pb2.Author(
                id=author.id,
                name=author.name,
                biography=author.biography,
                nationality=author.nationality
            )

    async def ListAuthors(self, request, context):
        async with self.session_factory() as session:
            result = await session.execute(select(Author))
            authors = result.scalars().all()
            
            return authors_pb2.AuthorList(
                authors=[
                    authors_pb2.Author(
                        id=a.id,
                        name=a.name,
                        biography=a.biography,
                        nationality=a.nationality
                    ) for a in authors
                ]
            )
