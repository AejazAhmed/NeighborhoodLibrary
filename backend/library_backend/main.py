import asyncio
import logging
import sys
import os

# Ensure we load modules from the current project directory (backend), preventing
# accidental imports from other projects in PYTHONPATH.
# main.py is in backend/library_backend/, so we want to add backend/ to sys.path.
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if project_root not in sys.path:
    sys.path.insert(0, project_root)
else:
    # Ensure it's first
    sys.path.remove(project_root)
    sys.path.insert(0, project_root)

# Configure logging immediately
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

import grpc
from concurrent import futures

from library_backend.database.session import AsyncSessionLocal, engine
from library_backend.database.models.base import Base

import sys
import os

# Stubs
from library_backend.stubs import authors_pb2_grpc
from library_backend.stubs import books_pb2_grpc
from library_backend.stubs import members_pb2_grpc
from library_backend.stubs import circulation_pb2_grpc

# Services
from library_backend.services.author_service import AuthorService
from library_backend.services.book_service import BookService
from library_backend.services.member_service import MemberService
from library_backend.services.circulation_service import CirculationService
from grpc_reflection.v1alpha import reflection
from library_backend.stubs import authors_pb2, books_pb2, members_pb2, circulation_pb2, common_pb2

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class LoggingInterceptor(grpc.aio.ServerInterceptor):
    async def intercept_service(self, continuation, handler_call_details):
        method = handler_call_details.method
        logger.info(f"Incoming RPC: {method}")
        try:
            return await continuation(handler_call_details)
        except Exception as e:
            logger.error(f"Error handling RPC {method}: {e}")
            raise

async def serve():

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    server = grpc.aio.server(
        futures.ThreadPoolExecutor(max_workers=10),
        interceptors=(LoggingInterceptor(),)
    )
    
    authors_pb2_grpc.add_AuthorServiceServicer_to_server(
        AuthorService(AsyncSessionLocal), server
    )
    book_service = BookService(AsyncSessionLocal)
    import inspect
    import library_backend.services.book_service as bs_module
    print(f"DEBUG: Loaded book_service from: {bs_module.__file__}", flush=True)
    

    try:
        with open(bs_module.__file__, 'r') as f:
            content = f.read()
            print(f"DEBUG: File content contains 'def UpdateBook': {'def UpdateBook' in content}", flush=True)
    except Exception as e:
        print(f"DEBUG: Could not read source file: {e}", flush=True)

    print(f"DEBUG: BookService instance: {book_service}", flush=True)
    print(f"DEBUG: Does BookService have UpdateBook? {hasattr(book_service, 'UpdateBook')}", flush=True)
    
    books_pb2_grpc.add_BookServiceServicer_to_server(
        book_service, server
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
