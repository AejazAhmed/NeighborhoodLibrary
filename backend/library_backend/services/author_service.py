import grpc
import uuid
import logging
from sqlalchemy.future import select
from sqlalchemy.ext.asyncio import AsyncSession
from google.protobuf.empty_pb2 import Empty
from sqlalchemy.exc import SQLAlchemyError

from library_backend.database.models.author import Author
from library_backend.stubs import authors_pb2, authors_pb2_grpc, common_pb2

logger = logging.getLogger(__name__)

class AuthorService(authors_pb2_grpc.AuthorServiceServicer):
    def __init__(self, session_factory):
        self.session_factory = session_factory

    async def CreateAuthor(self, request, context):
        logger.info(f"CreateAuthor called with name={request.name}")
        if not request.name.strip():
            context.abort(grpc.StatusCode.INVALID_ARGUMENT, "Author name cannot be empty")
            
        try:
            async with self.session_factory() as session:
                author = Author(
                    name=request.name,
                    biography=request.biography,
                    nationality=request.nationality
                )
                session.add(author)
                await session.commit()
                await session.refresh(author)
                
                logger.info(f"Author created successfully. ID: {author.id}")
                return authors_pb2.Author(
                    id=author.id,
                    name=author.name,
                    biography=author.biography,
                    nationality=author.nationality
                )
        except SQLAlchemyError as e:
            logger.error(f"Database error in CreateAuthor: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in CreateAuthor: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def GetAuthor(self, request, context):
        logger.info(f"GetAuthor called with id={request.id}")
        try:
            async with self.session_factory() as session:
                result = await session.execute(select(Author).where(Author.id == request.id))
                author = result.scalar_one_or_none()
                
                if not author:
                    logger.warning(f"Author not found: {request.id}")
                    context.abort(grpc.StatusCode.NOT_FOUND, "Author not found")
                
                return authors_pb2.Author(
                    id=author.id,
                    name=author.name,
                    biography=author.biography,
                    nationality=author.nationality
                )
        except SQLAlchemyError as e:
            logger.error(f"Database error in GetAuthor: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in GetAuthor: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def ListAuthors(self, request, context):
        logger.info("ListAuthors called")
        try:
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
        except SQLAlchemyError as e:
            logger.error(f"Database error in ListAuthors: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in ListAuthors: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))
