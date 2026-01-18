import React, { useState, useEffect } from 'react';
import {
    RefreshCw,
    ArrowRightLeft,
    CheckCircle2,
    AlertCircle,
    Search,
    Calendar,
    User,
    Book as BookIcon,
    ChevronRight
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { useBookStore } from '../store/useBookStore';
import { useMemberStore } from '../store/useMemberStore';
import { useCirculationStore } from '../store/useCirculationStore';
import { TransactionStatus } from '../types';
import { format, isPast } from 'date-fns';

const Circulation: React.FC = () => {
    const { books, fetchBooks } = useBookStore();
    const { members, fetchMembers } = useMemberStore();
    const { transactions, issueBook, returnBook, getActiveTransactions, fetchActiveTransactions, isLoading, error } = useCirculationStore();

    useEffect(() => {
        fetchBooks();
        fetchMembers();
        fetchActiveTransactions();
    }, [fetchBooks, fetchMembers, fetchActiveTransactions]);

    const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
    const [issueData, setIssueData] = useState({
        memberId: '',
        bookId: '',
        days: 14
    });

    const activeTransactions = getActiveTransactions();

    const [returningTransactionId, setReturningTransactionId] = useState<string | null>(null);

    const handleIssue = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!issueData.memberId || !issueData.bookId) {
            alert('Please select both a member and a book.');
            return;
        }

        const success = await issueBook(issueData.bookId, issueData.memberId, issueData.days);
        if (success) {
            setIsIssueModalOpen(false);
            setIssueData({ memberId: '', bookId: '', days: 14 });
        }
    };

    const confirmReturn = async () => {
        if (returningTransactionId) {
            await returnBook(returningTransactionId);
            setReturningTransactionId(null);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white flex items-center">
                        Circulation Management
                        {isLoading && <RefreshCw className="w-5 h-5 ml-4 animate-spin text-primary-500" />}
                    </h1>
                    <p className="text-slate-400">Track book issues, returns, and overdue status.</p>
                </div>
                <Button onClick={() => setIsIssueModalOpen(true)} className="!bg-purple-600 hover:bg-purple-700">
                    <ArrowRightLeft className="w-4 h-4 mr-2" />
                    Issue New Book
                </Button>
            </div>

            {
                error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-lg flex items-center gap-3">
                        <AlertCircle className="w-5 h-5" />
                        <p>{error}</p>
                    </div>
                )
            }

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Active Transactions List */}
                <Card className="lg:col-span-3">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-white">Active Loans</h2>
                        <div className="flex gap-2 text-xs">
                            <span className="flex items-center gap-1 text-slate-400">
                                <div className="w-2 h-2 rounded-full bg-blue-500" /> Issued
                            </span>
                            <span className="flex items-center gap-1 text-slate-400">
                                <div className="w-2 h-2 rounded-full bg-red-500" /> Overdue
                            </span>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {activeTransactions.map((t) => {
                            const book = books.find(b => b.id === t.bookId);
                            const member = members.find(m => m.id === t.memberId);
                            const overdue = isPast(new Date(t.dueDate)) && t.status !== TransactionStatus.Returned;

                            return (
                                <div key={t.id} className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/50 flex flex-col md:flex-row items-center gap-6 group hover:border-slate-600 transition-all">
                                    <div className={`p-3 rounded-lg ${overdue ? 'bg-red-500/10' : 'bg-blue-500/10'}`}>
                                        <RefreshCw className={`w-6 h-6 ${overdue ? 'text-red-500' : 'text-blue-500'}`} />
                                    </div>

                                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
                                        <div>
                                            <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Book info</p>
                                            <h4 className="text-white font-medium mt-1 truncate">{book?.title}</h4>
                                            <p className="text-slate-400 text-sm truncate">{book?.isbn}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Issued To</p>
                                            <h4 className="text-white font-medium mt-1 truncate">{member?.name}</h4>
                                            <p className="text-slate-400 text-sm truncate">{member?.email}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Due Date</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Calendar className={`w-4 h-4 ${overdue ? 'text-red-400' : 'text-slate-400'}`} />
                                                <span className={overdue ? 'text-red-400 font-bold' : 'text-slate-300'}>
                                                    {format(new Date(t.dueDate), 'MMM dd, yyyy')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-row md:flex-col gap-2 w-full md:w-auto">
                                        <Button variant="secondary" size="sm" className="flex-1 !bg-slate-700/50 hover:!bg-green-600" onClick={() => setReturningTransactionId(t.id)}>
                                            <CheckCircle2 className="w-4 h-4 mr-2" />
                                            Return
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}

                        {activeTransactions.length === 0 && (
                            <div className="py-20 text-center border-2 border-dashed border-slate-700/50 rounded-2xl">
                                <ArrowRightLeft className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                                <p className="text-slate-500 font-medium">No active book loans at the moment</p>
                                <Button variant="ghost" className="mt-4" onClick={() => setIsIssueModalOpen(true)}>
                                    Issue a book now
                                </Button>
                            </div>
                        )}
                    </div>
                </Card>

                {/* Sidebar help / Stats */}
                <div className="space-y-6">
                    <Card className="bg-gradient-to-br from-primary-600/20 to-secondary-600/20 border-primary-500/20">
                        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-yellow-500" />
                            Quick Info
                        </h3>
                        <ul className="text-sm text-slate-400 space-y-3">
                            <li className="flex items-start gap-2">
                                <ChevronRight className="w-4 h-4 text-primary-400 shrink-0 mt-0.5" />
                                Standard loan period is 14 days.
                            </li>
                            <li className="flex items-start gap-2">
                                <ChevronRight className="w-4 h-4 text-primary-400 shrink-0 mt-0.5" />
                                Fines are calculated automatically upon return.
                            </li>
                            <li className="flex items-start gap-2">
                                <ChevronRight className="w-4 h-4 text-primary-400 shrink-0 mt-0.5" />
                                Members with overdue books cannot issue more.
                            </li>
                        </ul>
                    </Card>

                    <Card className="bg-slate-800/40">
                        <h3 className="text-lg font-bold text-white mb-4">Inventory Status</h3>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-400 text-sm">Available Books</span>
                                <span className="text-white font-bold">{books.reduce((acc, b) => acc + b.available, 0)}</span>
                            </div>
                            <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                                <div
                                    className="bg-primary-500 h-full"
                                    style={{ width: `${(books.reduce((acc, b) => acc + b.available, 0) / books.reduce((acc, b) => acc + b.quantity, 0)) * 100}%` }}
                                />
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-400 text-sm">Issued Percentage</span>
                                <span className="text-white font-bold">
                                    {Math.round((activeTransactions.length / books.reduce((acc, b) => acc + b.quantity, 0)) * 100)}%
                                </span>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>

            {/* Issue Modal */}
            <Modal
                isOpen={isIssueModalOpen}
                onClose={() => setIsIssueModalOpen(false)}
                title="Issue Book to Member"
                size="lg"
            >
                <form onSubmit={handleIssue} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                            <User className="w-4 h-4 text-primary-400" />
                            Select Member
                        </label>
                        <select
                            className="input-field w-full"
                            value={issueData.memberId}
                            onChange={e => setIssueData({ ...issueData, memberId: e.target.value })}
                            required
                        >
                            <option value="">Choose a member...</option>
                            {members.map(m => (
                                <option key={m.id} value={m.id}>{m.name} ({m.email})</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                            <BookIcon className="w-4 h-4 text-primary-400" />
                            Select Book
                        </label>
                        <select
                            className="input-field w-full"
                            value={issueData.bookId}
                            onChange={e => setIssueData({ ...issueData, bookId: e.target.value })}
                            required
                        >
                            <option value="">Choose a book...</option>
                            {books.filter(b => b.available > 0).map(b => (
                                <option key={b.id} value={b.id}>{b.title} ({b.available} available)</option>
                            ))}
                        </select>
                    </div>

                    <Input
                        label="Loan Period (Days)"
                        type="number"
                        value={issueData.days}
                        onChange={e => setIssueData({ ...issueData, days: parseInt(e.target.value) })}
                        required
                        min={1}
                        max={60}
                    />

                    <div className="pt-4 flex gap-3">
                        <Button type="submit" className="flex-1 !bg-purple-600 hover:bg-purple-700">
                            Confirm Loan Initiation
                        </Button>
                        <Button variant="secondary" type="button" onClick={() => setIsIssueModalOpen(false)}>
                            Cancel
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Return Confirmation Modal */}
            <Modal
                isOpen={!!returningTransactionId}
                onClose={() => setReturningTransactionId(null)}
                title="Confirm Book Return"
                size="md"
            >
                <div>
                    <p className="text-slate-300 mb-6">
                        Are you sure you want to process this return?
                        <br />
                        <span className="text-sm text-slate-500 mt-2 block">
                            This action will calculate any applicable overdue fines and update the book's inventory status.
                        </span>
                    </p>
                    <div className="flex justify-end gap-3">
                        <Button variant="secondary" onClick={() => setReturningTransactionId(null)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-green-600 hover:bg-green-700 text-white"
                            onClick={confirmReturn}
                        >
                            Confirm Return
                        </Button>
                    </div>
                </div>
            </Modal>
        </div >
    );
};

export default Circulation;
