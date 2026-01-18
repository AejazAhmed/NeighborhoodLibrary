import { create } from 'zustand';
import { MemberStatus, type Member } from '../types';
import { MemberServiceClient } from '../stubs/members.client';
import { transport } from '../api/grpc-client';
import { Empty } from '../stubs/google/protobuf/empty';
import { MemberRole } from '../stubs/common';

const memberClient = new MemberServiceClient(transport);

interface MemberStore {
    members: Member[];
    isLoading: boolean;
    error: string | null;
    fetchMembers: () => Promise<void>;
    addMember: (member: Omit<Member, 'id'>) => Promise<void>;
    updateMember: (id: string, member: Partial<Member>) => Promise<void>;
    deleteMember: (id: string) => Promise<void>;
    searchMembers: (query: string) => Member[];
    getMemberById: (id: string) => Member | undefined;
}

export const useMemberStore = create<MemberStore>((set, get) => ({
    members: [],
    isLoading: false,
    error: null,

    fetchMembers: async () => {
        set({ isLoading: true, error: null });
        try {
            const { response } = await memberClient.listMembers({});
            const mappedMembers: Member[] = (response.members || []).map(m => ({
                id: m.id,
                name: m.name,
                email: m.email,
                phone: 'N/A',
                membershipDate: m.membershipDate ? new Date(Number(m.membershipDate.seconds) * 1000) : new Date(),
                status: MemberStatus.Active,
            }));
            set({ members: mappedMembers, isLoading: false });
        } catch (err: any) {
            console.error('Member fetch error:', err);
            const apiBase = import.meta.env.VITE_GRPC_API_URL || "relative (proxy)";
            set({ error: `Connection Error: ${err.message}. (API: ${apiBase})`, isLoading: false });
        }
    },

    addMember: async (member) => {
        set({ isLoading: true, error: null });
        try {
            const { response } = await memberClient.registerMember({
                name: member.name,
                email: member.email,
                password: "password123", // Default password for newly added members
                role: MemberRole.MEMBER,
            });

            const newMember: Member = {
                ...member,
                id: response.id,
                membershipDate: response.membershipDate ? new Date(Number(response.membershipDate.seconds) * 1000) : new Date(),
            };

            set((state) => ({
                members: [...state.members, newMember],
                isLoading: false
            }));
        } catch (err: any) {
            set({ error: err.message || 'Failed to register member', isLoading: false });
        }
    },

    updateMember: async (id, updatedMember) => {
        set({ isLoading: true, error: null });
        try {
            // We need the full member object to update, or at least the required fields
            // Since updatedMember is Partial, we might need to merge it with existing data
            const existingMember = get().members.find(m => m.id === id);
            if (!existingMember) throw new Error("Member not found");

            const finalMember = { ...existingMember, ...updatedMember };

            const { response } = await memberClient.updateMember({
                id: id,
                name: finalMember.name,
                email: finalMember.email,
                role: MemberRole.MEMBER, // Preserving role or default
            });

            set((state) => ({
                members: state.members.map((member) =>
                    member.id === id ? {
                        ...member,
                        name: response.name,
                        email: response.email,
                        // Update other fields if response returns them
                    } : member
                ),
                isLoading: false
            }));
        } catch (err: any) {
            set({ error: err.message || 'Failed to update member', isLoading: false });
        }
    },

    deleteMember: async (id) => {
        set({ isLoading: true, error: null });
        try {
            await memberClient.deleteMember({ id });
            set((state) => ({
                members: state.members.filter((member) => member.id !== id),
                isLoading: false
            }));
        } catch (err: any) {
            set({ error: err.message || 'Failed to delete member', isLoading: false });
        }
    },

    searchMembers: (query) => {
        const { members } = get();
        const lowerQuery = query.toLowerCase();
        return members.filter(
            (member) =>
                member.name.toLowerCase().includes(lowerQuery) ||
                member.email.toLowerCase().includes(lowerQuery)
        );
    },

    getMemberById: (id) => {
        const { members } = get();
        return members.find((member) => member.id === id);
    },
}));
