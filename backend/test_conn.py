import asyncio
import grpc
import logging
from library_backend.stubs import books_pb2, books_pb2_grpc
from google.protobuf.empty_pb2 import Empty

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

async def test_backend():
    logger.info("--- gRPC Diagnostic Tool ---")
    logger.info("1. Testing connection to 127.0.0.1:50051...")
    
    try:
        # We use a short timeout to see if it's hanging
        async with grpc.aio.insecure_channel('127.0.0.1:50051') as channel:
            stub = books_pb2_grpc.BookServiceStub(channel)
            logger.info("2. Sending ListBooks request...")
            response = await stub.ListBooks(Empty(), timeout=5.0)
            logger.info(f"✅ Success! Server responded with {len(response.books)} books.")
    except asyncio.TimeoutError:
        logger.error("❌ Timeout: The server is listening but NOT responding. (Likely a database hang)")
    except grpc.aio.AioRpcError as e:
        logger.error(f"❌ gRPC Error: {e.code()} - {e.details()}")
    except Exception as e:
        logger.error(f"❌ Connection Failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_backend())
