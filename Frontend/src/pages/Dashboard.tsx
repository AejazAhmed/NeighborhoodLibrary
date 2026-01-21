import React from 'react';
import {
    BookOpen,
    Users,
    Clock,
    AlertCircle,
    Plus,
    ArrowRight,
    TrendingUp,
    Activity,
    RefreshCw
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useBookStore } from '../store/useBookStore';
import { useMemberStore } from '../store/useMemberStore';
import { useCirculationStore } from '../store/useCirculationStore';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { TransactionStatus } from '../types';
import { useEffect } from 'react';
import { AppRoutes } from '../routes/AppRoutes';

const Dashboard: React.FC = () => {
    const navigate = useNavigate();
    const { books, fetchBooks, error: bookError } = useBookStore();
    const { members, fetchMembers, error: memberError } = useMemberStore();
    const { transactions, fetchActiveTransactions, error: circulationError } = useCirculationStore();

    useEffect(() => {
        fetchBooks();
        fetchMembers();
        fetchActiveTransactions();
    }, [fetchBooks, fetchMembers, fetchActiveTransactions]);

    const totalBooks = books.reduce((acc, book) => acc + book.quantity, 0);
    const issuedBooks = transactions.filter(t => t.status === TransactionStatus.Issued || t.status === TransactionStatus.Overdue).length;
    const totalMembers = members.length;
    const overdueBooks = transactions.filter(t => t.status === TransactionStatus.Overdue).length;

    const stats = [
        { label: 'Total Books', value: totalBooks, icon: BookOpen, color: 'text-blue-500', bg: 'bg-blue-500/10' },
        { label: 'Issued Books', value: issuedBooks, icon: Clock, color: 'text-purple-500', bg: 'bg-purple-500/10' },
        { label: 'Total Members', value: totalMembers, icon: Users, color: 'text-green-500', bg: 'bg-green-500/10' },
        { label: 'Overdue Books', value: overdueBooks, icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-500/10' },
    ];

    const recentTransactions = [...transactions].sort((a, b) =>
        new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime()
    ).slice(0, 5);

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Welcome Section */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2">Library Dashboard</h1>
                    <p className="text-slate-400">Monitor library metrics and circulation in real-time.</p>
                </div>
                <div className="flex gap-3">
                    <Button variant="secondary" onClick={() => navigate(AppRoutes.CIRCULATION)}>
                        <Activity className="w-4 h-4 mr-2" />
                        Quick Return
                    </Button>
                    <Button onClick={() => navigate(AppRoutes.BOOKS)}>
                        <Plus className="w-4 h-4 mr-2" />
                        Add New Book
                    </Button>
                </div>
            </div>
            <p className="text-slate-400">Welcome to your neighborhood library management system.</p>

            {/* Show errors from stores if any */}
            {(bookError || memberError || circulationError) && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-lg flex items-center gap-3">
                    <AlertCircle className="w-5 h-5" />
                    <div>
                        {bookError && <p>Books: {bookError}</p>}
                        {memberError && <p>Members: {memberError}</p>}
                        {circulationError && <p>Circulation: {circulationError}</p>}
                    </div>
                </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {books.length === 0 && members.length === 0 && transactions.length === 0 ? (
                    // Loading Skeleton for Stats
                    Array.from({ length: 4 }).map((_, i) => (
                        <Card key={i} className="animate-pulse h-32">
                            <div className="flex items-center justify-between">
                                <div className="w-1/2 h-4 bg-slate-700 rounded mb-2"></div>
                                <div className="w-12 h-12 bg-slate-700 rounded-xl"></div>
                            </div>
                            <div className="w-1/3 h-8 bg-slate-700 rounded mt-2"></div>
                        </Card>
                    ))
                ) : stats.map((stat) => (
                    <Card key={stat.label} hover>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-slate-400 text-sm font-medium">{stat.label}</p>
                                <h3 className="text-3xl font-bold text-white mt-2">{stat.value}</h3>
                            </div>
                            <div className={`p-4 rounded-xl ${stat.bg}`}>
                                <stat.icon className={`w-8 h-8 ${stat.color}`} />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-slate-500">
                            <TrendingUp className="w-3 h-3 mr-1 text-green-500" />
                            <span className="text-green-500 font-medium">+12%</span>
                            <span className="ml-2">from last month</span>
                        </div>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Recent Activity Table */}
                <Card className="lg:col-span-2">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-white">Recent Activity</h2>
                        <Button variant="ghost" size="sm" onClick={() => navigate(AppRoutes.CIRCULATION)}>
                            View All
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-slate-700">
                                    <th className="pb-4 pt-0 font-semibold text-slate-400">Book</th>
                                    <th className="pb-4 pt-0 font-semibold text-slate-400">Member</th>
                                    <th className="pb-4 pt-0 font-semibold text-slate-400">Date</th>
                                    <th className="pb-4 pt-0 font-semibold text-slate-400 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700/50">
                                {transactions.length === 0 && books.length === 0 && members.length === 0 ? (
                                    // Loading skeleton for table rows
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr key={i} className="animate-pulse">
                                            <td className="py-4"><div className="h-4 bg-slate-700 rounded w-3/4"></div></td>
                                            <td className="py-4"><div className="h-4 bg-slate-700 rounded w-1/2"></div></td>
                                            <td className="py-4"><div className="h-4 bg-slate-700 rounded w-1/3"></div></td>
                                            <td className="py-4 text-right"><div className="h-6 bg-slate-700 rounded w-16 ml-auto"></div></td>
                                        </tr>
                                    ))
                                ) : recentTransactions.map((t) => {
                                    const book = books.find(b => b.id === t.bookId);
                                    const member = members.find(m => m.id === t.memberId);
                                    return (
                                        <tr key={t.id} className="group hover:bg-slate-700/20 transition-colors">
                                            <td className="py-4 text-white font-medium">{book?.title || 'Unknown Book'}</td>
                                            <td className="py-4 text-slate-300">{member?.name || 'Unknown Member'}</td>
                                            <td className="py-4 text-slate-400 text-sm">
                                                {format(new Date(t.issueDate), 'MMM d, yyyy')}
                                            </td>
                                            <td className="py-4 text-right">
                                                <Badge
                                                    variant={t.status === TransactionStatus.Issued ? 'info' : t.status === TransactionStatus.Overdue ? 'danger' : 'success'}
                                                >
                                                    {t.status}
                                                </Badge>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {recentTransactions.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="py-8 text-center text-slate-500">No recent activity found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </Card>

                {/* Categories Distribution / Extra Info */}
                <Card>
                    <h2 className="text-xl font-bold text-white mb-6">Quick Link</h2>
                    <div className="space-y-4">
                        <Button variant="secondary" className="w-full justify-start py-6 bg-slate-800/50 hover:bg-slate-700/50 group" onClick={() => navigate(AppRoutes.BOOKS)}>
                            <div className="p-3 bg-blue-500/10 rounded-lg group-hover:bg-blue-500/20 transition-colors mr-4">
                                <BookOpen className="w-6 h-6 text-blue-500" />
                            </div>
                            <div className="text-left">
                                <p className="font-bold text-white text-lg">Inventory</p>
                                <p className="text-slate-400 text-sm">Browse and manage collection</p>
                            </div>
                        </Button>

                        <Button variant="secondary" className="w-full justify-start py-6 bg-slate-800/50 hover:bg-slate-700/50 group" onClick={() => navigate(AppRoutes.MEMBERS)}>
                            <div className="p-3 bg-green-500/10 rounded-lg group-hover:bg-green-500/20 transition-colors mr-4">
                                <Users className="w-6 h-6 text-green-500" />
                            </div>
                            <div className="text-left">
                                <p className="font-bold text-white text-lg">Members</p>
                                <p className="text-slate-400 text-sm">View and edit directory</p>
                            </div>
                        </Button>

                        <Button variant="secondary" className="w-full justify-start py-6 bg-slate-800/50 hover:bg-slate-700/50 group" onClick={() => navigate(AppRoutes.CIRCULATION)}>
                            <div className="p-3 bg-purple-500/10 rounded-lg group-hover:bg-purple-500/20 transition-colors mr-4">
                                <RefreshCw className="w-6 h-6 text-purple-500" />
                            </div>
                            <div className="text-left">
                                <p className="font-bold text-white text-lg">Loans</p>
                                <p className="text-slate-400 text-sm">Check book circulation</p>
                            </div>
                        </Button>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default Dashboard;
