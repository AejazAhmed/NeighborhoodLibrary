import asyncio
import grpc
import members_pb2
import members_pb2_grpc
import common_pb2

async def run():
    async with grpc.aio.insecure_channel('localhost:50051') as channel:
        stub = members_pb2_grpc.MemberServiceStub(channel)

        print("1. Registering Member...")
        try:
            register_req = members_pb2.RegisterMemberRequest(
                name="Test Member",
                email="test@example.com",
                role=common_pb2.MEMBER
            )
            created_member = await stub.RegisterMember(register_req)
            print(f"   Created: {created_member.id}, {created_member.name}, {created_member.email}")
        except grpc.RpcError as e:
            if e.code() == grpc.StatusCode.ALREADY_EXISTS:
                 print("   Member already exists (expected if re-running)")
                 # Try to find it to get ID
                 # In a real test we might list or clean up first, but let's assume valid flow
            else:
                print(f"   Failed to register: {e}")
                return

        member_id = created_member.id

        # print("\n2. Getting Member...")
        # get_req = common_pb2.IdRequest(id=member_id)
        # fetched_member = await stub.GetMember(get_req)
        # print(f"   Fetched: {fetched_member.name} ({fetched_member.email})")

        # print("\n3. Updating Member...")
        # update_req = members_pb2.UpdateMemberRequest(
        #     id=member_id,
        #     name="Updated Name",
        #     email="updated@example.com",
        #     role=common_pb2.MEMBER
        # )
        # updated_member = await stub.UpdateMember(update_req)
        # print(f"   Updated: {updated_member.name}, {updated_member.email}")

        # assert updated_member.name == "Updated Name"
        # assert updated_member.email == "updated@example.com"

        # print("\n4. Deleting Member...")
        # delete_req = common_pb2.IdRequest(id=member_id)
        # await stub.DeleteMember(delete_req)
        # print("   Deleted.")

        # print("\n5. Verifying Deletion...")
        # try:
        #     await stub.GetMember(get_req)
        #     print("   Error: Member still exists!")
        # except grpc.RpcError as e:
        #     if e.code() == grpc.StatusCode.NOT_FOUND:
        #         print("   Member not found (Success)")
        #     else:
        #         print(f"   Unexpected error: {e}")

if __name__ == "__main__":
    asyncio.run(run())
