import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Category, type Book } from '../../types';
import { useBookStore } from '../../store/useBookStore';
import { useToast } from '../common/Toast';

interface BookFormProps {
    editingBook: Book | null;
    onClose: () => void;
    onAddAuthor: () => void;
}

export const BookForm: React.FC<BookFormProps> = ({
    editingBook,
    onClose,
    onAddAuthor
}) => {
    const { authors, addBook, updateBook, isLoading } = useBookStore();
    const { showToast } = useToast();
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

    // Update form data if editingBook changes
    useEffect(() => {
        if (editingBook) {
            setFormData({ ...editingBook });
        }
    }, [editingBook]);

    const [errors, setErrors] = useState<Record<string, string>>({});

    const validate = () => {
        const newErrors: Record<string, string> = {};
        if (!formData.title.trim()) newErrors.title = "Title is required";
        if (!formData.isbn.trim()) newErrors.isbn = "ISBN is required";
        if (!formData.authorId) newErrors.authorId = "Author is required";
        if (formData.quantity < 0) newErrors.quantity = "Quantity cannot be negative";
        if (formData.publishedYear < 1000 || formData.publishedYear > new Date().getFullYear() + 1) {
            newErrors.publishedYear = "Invalid published year";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validate()) {
            showToast("Please fix the errors in the form", "error");
            return;
        }

        const trimmedData = {
            ...formData,
            title: formData.title.trim(),
            author: formData.author.trim(),
            isbn: formData.isbn.trim(),
            description: formData.description?.trim() || ''
        };

        try {
            if (editingBook) {
                await updateBook(editingBook.id, trimmedData);
                showToast("Book updated successfully", "success");
            } else {
                await addBook(trimmedData);
                showToast("Book added successfully", "success");
            }
            onClose();
        } catch (error) {
            console.error("Form submission error", error);
            showToast("Failed to save book", "error");
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <Input
                label="Book Title"
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. The Great Gatsby"
                error={errors.title}
                required
            />
            <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                    <label className="block text-sm font-medium text-slate-300 mb-2">Author</label>
                    <div className="flex gap-2">
                        <select
                            className={`input-field w-full ${errors.authorId ? 'border-red-500' : ''}`}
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
                    {errors.authorId && <p className="mt-1 text-sm text-red-400">{errors.authorId}</p>}
                </div>
                <Input
                    label="ISBN"
                    value={formData.isbn}
                    onChange={e => setFormData({ ...formData, isbn: e.target.value })}
                    placeholder="e.g. 978-0-7432..."
                    error={errors.isbn}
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
                    error={errors.publishedYear}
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
                    error={errors.quantity}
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
                <Button
                    type="submit"
                    className="flex-1"
                    isLoading={isLoading}
                    disabled={isLoading}
                >
                    {editingBook ? 'Update Book' : 'Add Book'}
                </Button>
                <Button variant="secondary" type="button" onClick={onClose} disabled={isLoading}>
                    Cancel
                </Button>
            </div>
        </form>
    );
};
