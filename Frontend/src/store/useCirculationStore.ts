import { create } from 'zustand';
import { TransactionStatus as UITransactionStatus, type Transaction } from '../types';
import { circulationService } from '../services/circulationService';
import { TransactionStatus as GrpcTransactionStatus } from '../stubs/common';
import { useBookStore } from './useBookStore';

interface CirculationStore {
    transactions: Transaction[];
    isLoading: boolean;
    error: string | null;
    issueBook: (bookId: string, memberId: string, days?: number) => Promise<boolean>;
    returnBook: (transactionId: string) => Promise<void>;
    fetchActiveTransactions: () => Promise<void>;
    fetchMemberHistory: (memberId: string) => Promise<void>;
    getActiveTransactions: () => Transaction[];
}

export const useCirculationStore = create<CirculationStore>((set, get) => ({
    transactions: [],
    isLoading: false,
    error: null,

    issueBook: async (bookId, memberId, days = 14) => {
        set({ isLoading: true, error: null });
        try {
            const newTx = await circulationService.issueBook({
                bookId,
                memberId,
                days,
            });

            set((state) => ({
                transactions: [...state.transactions, newTx],
                isLoading: false
            }));

            // Sync book store
            useBookStore.getState().fetchBooks();
            return true;
        } catch (err: any) {
            set({ error: err.message || 'Failed to issue book', isLoading: false });
            return false;
        }
    },

    returnBook: async (transactionId) => {
        set({ isLoading: true, error: null });
        try {
            const updatedTx = await circulationService.returnBook({
                transactionId,
            });

            set((state) => ({
                transactions: state.transactions.map((t) =>
                    t.id === transactionId ? updatedTx : t
                ),
                isLoading: false
            }));

            // Sync book store
            useBookStore.getState().fetchBooks();
        } catch (err: any) {
            set({ error: err.message || 'Failed to return book', isLoading: false });
        }
    },

    fetchActiveTransactions: async () => {
        set({ isLoading: true, error: null });
        try {
            const transactions = await circulationService.listActiveTransactions();
            set({ transactions: transactions || [], isLoading: false });
        } catch (err: any) {
            console.error('Circulation fetch error:', err);
            const apiBase = import.meta.env.VITE_GRPC_API_URL || "relative (proxy)";
            set({ error: `Connection Error: ${err.message}. (API: ${apiBase})`, isLoading: false });
        }
    },

    fetchMemberHistory: async (memberId) => {
        set({ isLoading: true, error: null });
        try {
            const transactions = await circulationService.getMemberHistory({ id: memberId });
            set({ transactions: transactions || [], isLoading: false });
        } catch (err: any) {
            set({ error: err.message || 'Failed to fetch member history', isLoading: false });
        }
    },

    getActiveTransactions: () => {
        const { transactions } = get();
        return transactions.filter(
            (t) =>
                t.status === UITransactionStatus.Issued ||
                t.status === UITransactionStatus.Overdue
        );
    },
}));
