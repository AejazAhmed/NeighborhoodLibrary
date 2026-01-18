import asyncio
import logging
import grpc
from concurrent import futures

from library_backend.database.session import AsyncSessionLocal, engine
from library_backend.database.models.base import Base

import sys
import os

# Add stubs to python path
sys.path.append(os.path.join(os.path.dirname(__file__), 'stubs'))

# Stubs
import authors_pb2_grpc
import books_pb2_grpc
import members_pb2_grpc
import circulation_pb2_grpc

# Services
from library_backend.services.author_service import AuthorService
from library_backend.services.book_service import BookService
from library_backend.services.member_service import MemberService
from library_backend.services.member_service import MemberService
from library_backend.services.circulation_service import CirculationService
from grpc_reflection.v1alpha import reflection
import authors_pb2
import books_pb2
import members_pb2
import circulation_pb2
import common_pb2

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class LoggingInterceptor(grpc.aio.ServerInterceptor):
    async def intercept_service(self, continuation, handler_call_details):
        method = handler_call_details.method
        logger.info(f"Incoming RPC: {method}")
        return await continuation(handler_call_details)

async def serve():
    # In production, you'd use Alembic migrations, 
    # but for first run/dev we can ensure tables exist if not using Alembic.
    # async with engine.begin() as conn:
    #     await conn.run_sync(Base.metadata.create_all)

    server = grpc.aio.server(
        futures.ThreadPoolExecutor(max_workers=10),
    )
    
    authors_pb2_grpc.add_AuthorServiceServicer_to_server(
        AuthorService(AsyncSessionLocal), server
    )
    books_pb2_grpc.add_BookServiceServicer_to_server(
        BookService(AsyncSessionLocal), server
    )
    members_pb2_grpc.add_MemberServiceServicer_to_server(
        MemberService(AsyncSessionLocal), server
    )
    circulation_pb2_grpc.add_CirculationServiceServicer_to_server(
        CirculationService(AsyncSessionLocal), server
    )

    SERVICE_NAMES = (
        authors_pb2.DESCRIPTOR.services_by_name['AuthorService'].full_name,
        books_pb2.DESCRIPTOR.services_by_name['BookService'].full_name,
        members_pb2.DESCRIPTOR.services_by_name['MemberService'].full_name,
        circulation_pb2.DESCRIPTOR.services_by_name['CirculationService'].full_name,
        reflection.SERVICE_NAME,
    )
    reflection.enable_server_reflection(SERVICE_NAMES, server)

    listen_addr = "0.0.0.0:50051"
    server.add_insecure_port(listen_addr)
    logger.info(f"Starting gRPC server on {listen_addr}")
    
    await server.start()
    await server.wait_for_termination()

if __name__ == "__main__":
    asyncio.run(serve())
