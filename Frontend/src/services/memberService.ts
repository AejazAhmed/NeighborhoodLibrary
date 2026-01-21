import { MemberServiceClient } from "../stubs/members.client";
import { transport } from "../api/grpc-client";
import { RegisterMemberRequest, UpdateMemberRequest } from "../stubs/members";
import { Empty } from "../stubs/google/protobuf/empty";
import { IdRequest } from "../stubs/common";
import { type Member, MemberStatus } from "../types";
import { Timestamp } from "../stubs/google/protobuf/timestamp";

export class MemberService {
    private client: MemberServiceClient;

    constructor() {
        this.client = new MemberServiceClient(transport);
    }

    private mapProtoToDomain(proto: any): Member {
        let membershipDate = new Date();
        if (proto.membershipDate) {
            // Check if it's a Timestamp object (seconds/nanos) or already a Date string/object
            if (proto.membershipDate.toDate) {
                membershipDate = proto.membershipDate.toDate();
            } else if (typeof proto.membershipDate === 'object' && 'seconds' in proto.membershipDate) {
                // Manual conversion if helper generic is lost
                membershipDate = new Date(Number(proto.membershipDate.seconds) * 1000);
            } else {
                membershipDate = new Date(proto.membershipDate);
            }
        }

        return {
            id: proto.id,
            name: proto.name,
            email: proto.email,
            phone: proto.phone || "", // Phone might be missing in proto definition? Checking stubs...
            membershipDate: membershipDate,
            status: (proto.role !== undefined) ? MemberStatus.Active : MemberStatus.Inactive, // Role logic mapping might be needed
            address: proto.address || ""
        };
    }

    async listMembers(): Promise<Member[]> {
        const { response } = await this.client.listMembers(Empty);
        return (response.members || []).map(m => this.mapProtoToDomain(m));
    }

    async createMember(request: RegisterMemberRequest): Promise<Member> {
        const { response } = await this.client.registerMember(request);
        return this.mapProtoToDomain(response);
    }

    async updateMember(request: UpdateMemberRequest): Promise<Member> {
        const { response } = await this.client.updateMember(request);
        return this.mapProtoToDomain(response);
    }

    async deleteMember(id: string): Promise<void> {
        await this.client.deleteMember({ id });
    }
}

export const memberService = new MemberService();
