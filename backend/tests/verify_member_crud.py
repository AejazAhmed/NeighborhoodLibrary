import asyncio
import grpc
import logging
import members_pb2
import members_pb2_grpc
import common_pb2

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

async def run():
    async with grpc.aio.insecure_channel('localhost:50051') as channel:
        stub = members_pb2_grpc.MemberServiceStub(channel)

        logger.info("1. Registering Member...")
        try:
            register_req = members_pb2.RegisterMemberRequest(
                name="Test Member",
                email="test@example.com",
                role=common_pb2.MEMBER
            )
            created_member = await stub.RegisterMember(register_req)
            logger.info(f"   Created: {created_member.id}, {created_member.name}, {created_member.email}")
        except grpc.RpcError as e:
            if e.code() == grpc.StatusCode.ALREADY_EXISTS:
                 logger.info("   Member already exists (expected if re-running)")
                 # Try to find it to get ID
                 # In a real test we might list or clean up first, but let's assume valid flow
            else:
                logger.error(f"   Failed to register: {e}")
                return

        member_id = created_member.id

        # logger.info("\n2. Getting Member...")
        # get_req = common_pb2.IdRequest(id=member_id)
        # fetched_member = await stub.GetMember(get_req)
        # logger.info(f"   Fetched: {fetched_member.name} ({fetched_member.email})")

        # logger.info("\n3. Updating Member...")
        # update_req = members_pb2.UpdateMemberRequest(
        #     id=member_id,
        #     name="Updated Name",
        #     email="updated@example.com",
        #     role=common_pb2.MEMBER
        # )
        # updated_member = await stub.UpdateMember(update_req)
        # logger.info(f"   Updated: {updated_member.name}, {updated_member.email}")

        # assert updated_member.name == "Updated Name"
        # assert updated_member.email == "updated@example.com"

        # logger.info("\n4. Deleting Member...")
        # delete_req = common_pb2.IdRequest(id=member_id)
        # await stub.DeleteMember(delete_req)
        # logger.info("   Deleted.")

        # logger.info("\n5. Verifying Deletion...")
        # try:
        #     await stub.GetMember(get_req)
        #     logger.info("   Error: Member still exists!")
        # except grpc.RpcError as e:
        #     if e.code() == grpc.StatusCode.NOT_FOUND:
        #         logger.info("   Member not found (Success)")
        #     else:
        #         logger.info(f"   Unexpected error: {e}")

if __name__ == "__main__":
    asyncio.run(run())
