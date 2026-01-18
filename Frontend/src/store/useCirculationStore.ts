import { create } from 'zustand';
import { TransactionStatus as UITransactionStatus, type Transaction } from '../types';
import { CirculationServiceClient } from '../stubs/circulation.client';
import { transport } from '../api/grpc-client';
import { Empty } from '../stubs/google/protobuf/empty';
import { TransactionStatus as GrpcTransactionStatus } from '../stubs/common';
import { useBookStore } from './useBookStore';

const circulationClient = new CirculationServiceClient(transport);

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
            const { response } = await circulationClient.issueBook({
                bookId,
                memberId,
                days,
            });

            const newTx: Transaction = {
                id: response.id,
                bookId: response.bookId,
                memberId: response.memberId,
                issueDate: response.issueDate ? new Date(Number(response.issueDate.seconds) * 1000) : new Date(),
                dueDate: response.dueDate ? new Date(Number(response.dueDate.seconds) * 1000) : new Date(),
                status: UITransactionStatus.Issued,
            };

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
            const { response } = await circulationClient.returnBook({
                transactionId,
            });

            set((state) => ({
                transactions: state.transactions.map((t) =>
                    t.id === transactionId
                        ? {
                            ...t,
                            returnDate: response.returnDate ? new Date(Number(response.returnDate.seconds) * 1000) : new Date(),
                            status: UITransactionStatus.Returned,
                            fine: response.fine,
                        }
                        : t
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
            // Using the newly added RPC method
            const { response } = await circulationClient.listActiveTransactions({});
            const mapped = (response.transactions || []).map(mapGrpcTxToUI);
            set({ transactions: mapped, isLoading: false });
        } catch (err: any) {
            console.error('Circulation fetch error:', err);
            const apiBase = import.meta.env.VITE_GRPC_API_URL || "relative (proxy)";
            set({ error: `Connection Error: ${err.message}. (API: ${apiBase})`, isLoading: false });
        }
    },

    fetchMemberHistory: async (memberId) => {
        set({ isLoading: true, error: null });
        try {
            const { response } = await circulationClient.getMemberHistory({ id: memberId });
            const mapped = response.transactions.map(mapGrpcTxToUI);
            set({ transactions: mapped, isLoading: false });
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

function mapGrpcTxToUI(tx: any): Transaction {
    const statusMap: Record<number, UITransactionStatus> = {
        [GrpcTransactionStatus.ISSUED]: UITransactionStatus.Issued,
        [GrpcTransactionStatus.RETURNED]: UITransactionStatus.Returned,
        [GrpcTransactionStatus.OVERDUE]: UITransactionStatus.Overdue,
    };

    return {
        id: tx.id,
        bookId: tx.bookId,
        memberId: tx.memberId,
        issueDate: tx.issueDate ? new Date(Number(tx.issueDate.seconds) * 1000) : new Date(),
        dueDate: tx.dueDate ? new Date(Number(tx.dueDate.seconds) * 1000) : new Date(),
        returnDate: tx.returnDate ? new Date(Number(tx.returnDate.seconds) * 1000) : undefined,
        status: statusMap[tx.status] || UITransactionStatus.Issued,
        fine: tx.fine,
    };
}
