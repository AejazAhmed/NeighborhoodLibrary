import React, { useState, useEffect } from 'react';
import { User, Book as BookIcon } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useBookStore } from '../../store/useBookStore';
import { useMemberStore } from '../../store/useMemberStore';
import { useCirculationStore } from '../../store/useCirculationStore';
import { useToast } from '../common/Toast';

interface IssueBookFormProps {
    onClose: () => void;
}

export const IssueBookForm: React.FC<IssueBookFormProps> = ({ onClose }) => {
    const { books, fetchBooks } = useBookStore();
    const { members, fetchMembers } = useMemberStore();
    const { issueBook, isLoading } = useCirculationStore();
    const { showToast } = useToast();

    useEffect(() => {
        fetchBooks();
        fetchMembers();
    }, [fetchBooks, fetchMembers]);

    const [issueData, setIssueData] = useState({
        memberId: '',
        bookId: '',
        days: 14
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!issueData.memberId || !issueData.bookId) {
            showToast('Please select both a member and a book.', 'error');
            return;
        }

        const success = await issueBook(issueData.bookId, issueData.memberId, issueData.days);
        if (success) {
            showToast('Book issued successfully', 'success');
            onClose();
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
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
                <Button type="submit" className="flex-1 !bg-purple-600 hover:bg-purple-700" isLoading={isLoading}>
                    Confirm Loan Initiation
                </Button>
                <Button variant="secondary" type="button" onClick={onClose} disabled={isLoading}>
                    Cancel
                </Button>
            </div>
        </form>
    );
};
