import { create } from 'zustand';
import { Category, type Book, type Author } from '../types';
import { bookService } from '../services/bookService';
import { authorService } from '../services/authorService';

interface BookStore {
    books: Book[];
    authors: Author[];
    isLoading: boolean;
    error: string | null;
    fetchBooks: () => Promise<void>;
    fetchAuthors: () => Promise<void>;
    addBook: (book: Omit<Book, 'id'>) => Promise<void>;
    addAuthor: (author: { name: string; biography: string; nationality: string }) => Promise<void>;
    updateBook: (id: string, book: Partial<Book>) => Promise<void>;
    deleteBook: (id: string) => Promise<void>;
    searchBooks: (query: string) => Book[];
    filterByCategory: (category: Category | 'All') => Book[];
    getBookById: (id: string) => Book | undefined;
}

export const useBookStore = create<BookStore>((set, get) => ({
    books: [],
    authors: [],
    isLoading: false,
    error: null,

    fetchAuthors: async () => {
        try {
            console.log("Fetching authors...");
            const authors = await authorService.listAuthors();
            console.log("Authors fetched:", authors);
            set({ authors: authors || [] });
        } catch (err: any) {
            console.error('Author fetch error:', err);
        }
    },

    addAuthor: async (authorData) => {
        set({ isLoading: true, error: null });
        try {
            const newAuthor = await authorService.createAuthor(authorData);
            set((state) => ({
                authors: [...state.authors, newAuthor],
                isLoading: false
            }));
        } catch (err: any) {
            set({ error: err.message || 'Failed to add author', isLoading: false });
        }
    },

    fetchBooks: async () => {
        set({ isLoading: true, error: null });
        try {
            const books = await bookService.listBooks();
            set({ books: books, isLoading: false });
        } catch (err: any) {
            console.error('Book fetch error:', err);
            const apiBase = import.meta.env.VITE_GRPC_API_URL || "relative (proxy)";
            set({ error: `Connection Error: ${err.message}. (API: ${apiBase})`, isLoading: false });
        }
    },

    addBook: async (book) => {
        set({ isLoading: true, error: null });
        try {
            let authorId = book.authorId || "";

            if (!authorId) {
                try {
                    const authorList = await authorService.listAuthors();
                    const existingAuthor = authorList.find(a =>
                        a.name.toLowerCase() === book.author.toLowerCase()
                    );

                    if (existingAuthor) {
                        authorId = existingAuthor.id;
                    } else {
                        const newAuthor = await authorService.createAuthor({
                            name: book.author,
                            biography: "Auto-generated during book creation",
                            nationality: "Unknown"
                        });
                        authorId = newAuthor.id;
                    }
                } catch (err) {
                    console.error("Failed to resolve author:", err);
                    throw new Error("Could not verify or create author. Backend might be unreachable.");
                }
            }

            const newBook = await bookService.createBook({
                title: book.title,
                isbn: book.isbn,
                authorId: authorId,
                quantity: book.quantity,
                publishedYear: book.publishedYear,
                category: book.category,
            });

            set((state) => ({
                books: [...state.books, newBook],
                isLoading: false
            }));
        } catch (err: any) {
            set({ error: err.message || 'Failed to add book', isLoading: false });
        }
    },

    updateBook: async (id, updatedFields) => {
        set({ isLoading: true, error: null });
        try {
            const updatedBook = await bookService.updateBook({
                id: id,
                title: updatedFields.title || "",
                isbn: updatedFields.isbn || "",
                authorId: updatedFields.authorId || "",
                quantity: updatedFields.quantity || 0,
                publishedYear: updatedFields.publishedYear || 0,
                category: updatedFields.category || "",
            });

            set((state) => ({
                books: state.books.map((b) =>
                    b.id === id ? updatedBook : b
                ),
                isLoading: false
            }));
        } catch (err: any) {
            console.error("Update book error:", err);
            set({ error: err.message || 'Failed to update book', isLoading: false });
        }
    },

    deleteBook: async (id) => {
        set({ isLoading: true, error: null });
        try {
            await bookService.deleteBook({ id });
            set((state) => ({
                books: state.books.filter((b) => b.id !== id),
                isLoading: false
            }));
        } catch (err: any) {
            console.error("Delete book error:", err);
            set({ error: err.message || 'Failed to delete book', isLoading: false });
        }
    },

    searchBooks: (query) => {
        const { books } = get();
        const lowerQuery = query.toLowerCase();
        return books.filter(
            (book) =>
                book.title.toLowerCase().includes(lowerQuery) ||
                book.author.toLowerCase().includes(lowerQuery) ||
                book.isbn.includes(lowerQuery)
        );
    },

    filterByCategory: (category) => {
        const { books } = get();
        if (category === 'All') return books;
        return books.filter((book) => book.category === category);
    },

    getBookById: (id) => {
        const { books } = get();
        return books.find((book) => book.id === id);
    },
}));
