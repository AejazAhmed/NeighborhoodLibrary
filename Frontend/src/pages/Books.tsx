import React, { useState, useEffect } from 'react';
import {
    Search,
    Filter,
    Plus,
    Edit2,
    Trash2,
    MoreVertical,
    ChevronDown,
    RefreshCw,
    AlertCircle
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { useBookStore } from '../store/useBookStore';
import { Category, type Book } from '../types';

const BookForm = ({
    editingBook,
    onClose,
    onAddAuthor
}: {
    editingBook: Book | null;
    onClose: () => void;
    onAddAuthor: () => void;
}) => {
    const { authors, addBook, updateBook } = useBookStore();
    const [formData, setFormData] = useState<Omit<Book, 'id'>>(
        editingBook ? { ...editingBook } : {
            title: '',
            author: '',
            authorId: '',
            isbn: '',
            category: Category.Fiction,
            quantity: 1,
            available: 1,
            publishedYear: new Date().getFullYear(),
            description: ''
        }
    );

    // Update form data if editingBook changes while component is mounted
    useEffect(() => {
        if (editingBook) {
            setFormData({ ...editingBook });
        }
    }, [editingBook]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingBook) {
            updateBook(editingBook.id, formData);
        } else {
            addBook(formData);
        }
        onClose();
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <Input
                label="Book Title"
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. The Great Gatsby"
                required
            />
            <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                    <label className="block text-sm font-medium text-slate-300 mb-2">Author</label>
                    <div className="flex gap-2">
                        <select
                            className="input-field w-full"
                            value={formData.authorId || ''}
                            onChange={e => {
                                const selectedId = e.target.value;
                                const selectedAuthor = authors.find(a => a.id === selectedId);
                                setFormData({
                                    ...formData,
                                    authorId: selectedId,
                                    author: selectedAuthor ? selectedAuthor.name : ''
                                });
                            }}
                            required
                        >
                            <option value="">Select Author...</option>
                            {authors.map(a => (
                                <option key={a.id} value={a.id}>{a.name}</option>
                            ))}
                        </select>
                        <Button type="button" size="sm" onClick={onAddAuthor} className="px-3" title="Add New Author">
                            <Plus className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
                <Input
                    label="ISBN"
                    value={formData.isbn}
                    onChange={e => setFormData({ ...formData, isbn: e.target.value })}
                    placeholder="e.g. 978-0-7432..."
                    required
                />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Category</label>
                    <select
                        className="input-field w-full"
                        value={formData.category}
                        onChange={e => setFormData({ ...formData, category: e.target.value as Category })}
                    >
                        {Object.values(Category).map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                </div>
                <Input
                    label="Published Year"
                    type="number"
                    value={formData.publishedYear}
                    onChange={e => setFormData({ ...formData, publishedYear: parseInt(e.target.value) })}
                    required
                />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <Input
                    label="Total Quantity"
                    type="number"
                    value={formData.quantity}
                    onChange={e => {
                        const val = parseInt(e.target.value);
                        setFormData({ ...formData, quantity: val, available: val });
                    }}
                    required
                />
                <Input
                    label="Description"
                    value={formData.description || ''}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Short overview..."
                />
            </div>
            <div className="flex gap-3 mt-6">
                <Button type="submit" className="flex-1">
                    {editingBook ? 'Update Book' : 'Add Book'}
                </Button>
                <Button variant="secondary" type="button" onClick={onClose}>
                    Cancel
                </Button>
            </div>
        </form>
    );
};

const AuthorForm = ({ onClose }: { onClose: () => void }) => {
    const { addAuthor } = useBookStore();
    const [authorData, setAuthorData] = useState({
        name: '',
        biography: '',
        nationality: ''
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await addAuthor(authorData);
        onClose();
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <Input
                label="Name"
                value={authorData.name}
                onChange={e => setAuthorData({ ...authorData, name: e.target.value })}
                required
            />
            <Input
                label="Nationality"
                value={authorData.nationality}
                onChange={e => setAuthorData({ ...authorData, nationality: e.target.value })}
                required
            />
            <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-300">Biography</label>
                <textarea
                    className="input-field w-full h-24 resize-none"
                    value={authorData.biography}
                    onChange={e => setAuthorData({ ...authorData, biography: e.target.value })}
                />
            </div>
            <div className="flex gap-3 mt-6">
                <Button type="submit" className="flex-1">Add Author</Button>
                <Button variant="secondary" type="button" onClick={onClose}>
                    Cancel
                </Button>
            </div>
        </form>
    );
};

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

    // Filtered books
    const filteredBooks = books.filter(book => {
        const matchesSearch = book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
            book.isbn.includes(searchQuery);
        const matchesCategory = selectedCategory === 'All' || book.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const handleEdit = (book: Book) => {
        setEditingBook(book);
        setIsModalOpen(true);
    };

    const handleDelete = (id: string) => {
        setDeletingBookId(id);
    };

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
            <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-slate-700 bg-slate-700/20">
                                <th className="px-6 py-4 font-semibold text-slate-300">Title</th>
                                <th className="px-6 py-4 font-semibold text-slate-300">Author</th>
                                <th className="px-6 py-4 font-semibold text-slate-300">Category</th>
                                <th className="px-6 py-4 font-semibold text-slate-300">Stock</th>
                                <th className="px-6 py-4 font-semibold text-slate-300">Availability</th>
                                <th className="px-6 py-4 font-semibold text-slate-300 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/50">
                            {filteredBooks.map((book) => (
                                <tr key={book.id} className="group hover:bg-slate-700/30 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col">
                                            <span className="text-white font-medium">{book.title}</span>
                                            <span className="text-slate-500 text-xs">{book.isbn}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-slate-300">{book.author}</td>
                                    <td className="px-6 py-4">
                                        <Badge variant="info">{book.category}</Badge>
                                    </td>
                                    <td className="px-6 py-4 text-slate-300">{book.quantity}</td>
                                    <td className="px-6 py-4">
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
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button variant="ghost" size="sm" className="!p-2 text-primary-400 hover:text-primary-300" onClick={() => handleEdit(book)}>
                                                <Edit2 className="w-4 h-4" />
                                            </Button>
                                            <Button variant="ghost" size="sm" className="!p-2 text-red-400 hover:text-red-300" onClick={() => handleDelete(book.id)}>
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredBooks.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                                        No books found matching your search.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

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
                        <Button variant="secondary" onClick={() => setDeletingBookId(null)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-red-500 hover:bg-red-600 text-white"
                            onClick={() => {
                                if (deletingBookId) {
                                    deleteBook(deletingBookId);
                                    setDeletingBookId(null);
                                }
                            }}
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
