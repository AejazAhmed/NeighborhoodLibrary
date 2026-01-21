import React, { useState, useEffect, useMemo } from 'react';
import {
    Search,
    Filter,
    Plus,
    Edit2,
    Trash2,
    RefreshCw,
    AlertCircle,
    ChevronDown
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { useBookStore } from '../store/useBookStore';
import { Category, type Book } from '../types';
import { BookForm } from '../components/books/BookForm';
import { DataTable } from '../components/common/DataTable';
import { useToast } from '../components/common/Toast';

import { AuthorForm } from '../components/authors/AuthorForm';

const Books: React.FC = () => {
    const { books, deleteBook, isLoading, error, fetchBooks, fetchAuthors } = useBookStore();

    useEffect(() => {
        fetchBooks();
        fetchAuthors();
    }, [fetchBooks, fetchAuthors]);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isAuthorModalOpen, setIsAuthorModalOpen] = useState(false);
    const [editingBook, setEditingBook] = useState<Book | null>(null);
    const [deletingBookId, setDeletingBookId] = useState<string | null>(null);

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 10;

    const { showToast } = useToast();

    // Filtered books
    const filteredBooks = useMemo(() => books.filter(book => {
        const matchesSearch = book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
            book.isbn.includes(searchQuery);
        const matchesCategory = selectedCategory === 'All' || book.category === selectedCategory;
        return matchesSearch && matchesCategory;
    }), [books, searchQuery, selectedCategory]);

    // Paginated Data
    const totalPages = Math.ceil(filteredBooks.length / pageSize);
    const currentData = filteredBooks.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const handleEdit = (book: Book) => {
        setEditingBook(book);
        setIsModalOpen(true);
    };

    const handleDelete = (id: string) => {
        setDeletingBookId(id);
    };

    const columns = [
        {
            header: "Title",
            className: "w-1/4",
            cell: (book: Book) => (
                <div className="flex flex-col">
                    <span className="text-white font-medium">{book.title}</span>
                    <span className="text-slate-500 text-xs">{book.isbn}</span>
                </div>
            )
        },
        {
            header: "Author",
            accessorKey: "author" as keyof Book,
            className: "text-slate-300"
        },
        {
            header: "Category",
            cell: (book: Book) => <Badge variant="info">{book.category}</Badge>
        },
        {
            header: "Stock",
            accessorKey: "quantity" as keyof Book,
            className: "text-slate-300"
        },
        {
            header: "Availability",
            cell: (book: Book) => (
                <div className="flex items-center gap-2">
                    <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div
                            className={`h-full rounded-full ${book.available > 0 ? 'bg-green-500' : 'bg-red-500'}`}
                            style={{ width: `${(book.available / book.quantity) * 100}%` }}
                        />
                    </div>
                    <span className={`text-xs ${book.available > 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {book.available} / {book.quantity}
                    </span>
                </div>
            )
        },
        {
            header: "Actions",
            className: "text-right",
            cell: (book: Book) => (
                <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="sm" className="!p-2 text-primary-400 hover:text-primary-300" onClick={(e) => { e.stopPropagation(); handleEdit(book); }}>
                        <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="!p-2 text-red-400 hover:text-red-300" onClick={(e) => { e.stopPropagation(); handleDelete(book.id); }}>
                        <Trash2 className="w-4 h-4" />
                    </Button>
                </div>
            )
        }
    ];

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header & Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h1 className="text-3xl font-bold text-white flex items-center">
                    Inventory Management
                    {isLoading && <RefreshCw className="w-5 h-5 ml-4 animate-spin text-primary-500" />}
                </h1>
                <Button onClick={() => { setEditingBook(null); setIsModalOpen(true); }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add New Book
                </Button>
            </div>

            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-center mb-6">
                    <AlertCircle className="w-5 h-5 mr-3" />
                    {error}
                </div>
            )}

            <Card className="!p-4">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Input
                            placeholder="Search by title, author, or ISBN..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            icon={<Search className="w-4 h-4" />}
                            className="!bg-slate-900/50"
                        />
                    </div>
                    <div className="flex gap-4">
                        <div className="relative group">
                            <select
                                className="input-field pl-10 pr-10 appearance-none min-w-[140px] !bg-slate-900/50"
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value as Category | 'All')}
                            >
                                <option value="All">All Categories</option>
                                {Object.values(Category).map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                        </div>
                    </div>
                </div>
            </Card>

            {/* Books Table */}
            <DataTable
                data={currentData}
                columns={columns}
                keyExtractor={(book) => book.id}
                isLoading={isLoading}
                emptyMessage="No books found matching your search."
                pagination={{
                    page: currentPage,
                    totalPages: totalPages,
                    onPageChange: setCurrentPage
                }}
            />

            {/* Add/Edit Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => { setIsModalOpen(false); setEditingBook(null); }}
                title={editingBook ? 'Edit Book' : 'Add New Book'}
                size="lg"
            >
                <BookForm
                    editingBook={editingBook}
                    onClose={() => { setIsModalOpen(false); setEditingBook(null); }}
                    onAddAuthor={() => setIsAuthorModalOpen(true)}
                />
            </Modal>

            <Modal
                isOpen={isAuthorModalOpen}
                onClose={() => setIsAuthorModalOpen(false)}
                title="Add New Author"
                size="md"
            >
                <AuthorForm onClose={() => setIsAuthorModalOpen(false)} />
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={!!deletingBookId}
                onClose={() => setDeletingBookId(null)}
                title="Confirm Deletion"
                size="sm"
            >
                <div className="space-y-4">
                    <p className="text-slate-300">
                        Are you sure you want to delete this book? This action cannot be undone.
                    </p>
                    <div className="flex gap-3 justify-end">
                        <Button variant="secondary" onClick={() => setDeletingBookId(null)} disabled={isLoading}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-red-500 hover:bg-red-600 text-white"
                            onClick={async () => {
                                if (deletingBookId) {
                                    try {
                                        await deleteBook(deletingBookId);
                                        showToast("Book deleted successfully", "success");
                                    } catch (err) {
                                        showToast("Failed to delete book", "error");
                                    }
                                    setDeletingBookId(null);
                                }
                            }}
                            isLoading={isLoading}
                        >
                            Delete Book
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default Books;
