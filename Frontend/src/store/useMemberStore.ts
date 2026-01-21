import { create } from 'zustand';
import { MemberStatus, type Member } from '../types';
import { memberService } from '../services/memberService';
import { MemberRole } from '../stubs/common';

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
            const members = await memberService.listMembers();
            set({ members: members || [], isLoading: false });
        } catch (err: any) {
            console.error('Member fetch error:', err);
            const apiBase = import.meta.env.VITE_GRPC_API_URL || "relative (proxy)";
            set({ error: `Connection Error: ${err.message}. (API: ${apiBase})`, isLoading: false });
        }
    },

    addMember: async (member) => {
        set({ isLoading: true, error: null });
        try {
            const newMember = await memberService.createMember({
                name: member.name,
                email: member.email,
                password: "password123", // Default password for newly added members
                role: MemberRole.MEMBER,
            });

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
            const existingMember = get().members.find(m => m.id === id);
            if (!existingMember) throw new Error("Member not found");

            const finalMember = { ...existingMember, ...updatedMember };

            const response = await memberService.updateMember({
                id: id,
                name: finalMember.name,
                email: finalMember.email,
                role: MemberRole.MEMBER, // Preserving role or default
            });

            set((state) => ({
                members: state.members.map((member) =>
                    member.id === id ? response : member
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
            await memberService.deleteMember(id);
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
