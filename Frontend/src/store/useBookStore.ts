import { create } from 'zustand';
import { Category, type Book } from '../types';
import { BookServiceClient } from '../stubs/books.client';
import { AuthorServiceClient } from '../stubs/authors.client';
import { transport } from '../api/grpc-client';
import { Empty } from '../stubs/google/protobuf/empty';
import { Author } from '../stubs/authors';

const bookClient = new BookServiceClient(transport);
const authorClient = new AuthorServiceClient(transport);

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
        // Don't set global isLoading to avoid flickering the whole page if just loading authors
        try {
            const { response } = await authorClient.listAuthors({});
            set({ authors: response.authors || [] });
        } catch (err: any) {
            console.error('Author fetch error:', err);
            // We don't block the UI error for authors usually, but we could
        }
    },

    addAuthor: async (authorData) => {
        set({ isLoading: true, error: null });
        try {
            const { response } = await authorClient.createAuthor(authorData);
            set((state) => ({
                authors: [...state.authors, response],
                isLoading: false
            }));
        } catch (err: any) {
            set({ error: err.message || 'Failed to add author', isLoading: false });
        }
    },

    fetchBooks: async () => {
        set({ isLoading: true, error: null });
        try {
            // Using {} for empty request as it's more standard for gRPC-Web clients
            const { response } = await bookClient.listBooks({});
            const mappedBooks: Book[] = (response.books || []).map(b => ({
                id: b.id,
                title: b.title,
                author: b.author?.name || 'Unknown Author',
                isbn: b.isbn,
                category: Category.Fiction,
                quantity: b.quantity,
                available: b.available,
                publishedYear: b.publishedYear,
            }));
            set({ books: mappedBooks, isLoading: false });
        } catch (err: any) {
            console.error('Book fetch error:', err);
            const apiBase = import.meta.env.VITE_GRPC_API_URL || "relative (proxy)";
            set({ error: `Connection Error: ${err.message}. (API: ${apiBase})`, isLoading: false });
        }
    },

    addBook: async (book) => {
        set({ isLoading: true, error: null });
        try {
            // Find or create author
            let authorId = "";
            try {
                // List all authors to find match
                // In a real app we might search, but here we list all
                const { response: authorList } = await authorClient.listAuthors({});
                const existingAuthor = authorList.authors.find(a =>
                    a.name.toLowerCase() === book.author.toLowerCase()
                );

                if (existingAuthor) {
                    authorId = existingAuthor.id;
                } else {
                    // Create new author
                    const { response: newAuthor } = await authorClient.createAuthor({
                        name: book.author,
                        biography: "Auto-generated during book creation",
                        nationality: "Unknown"
                    });
                    authorId = newAuthor.id;
                }
            } catch (err) {
                console.error("Failed to resolve author:", err);
                // Fallback to a UUID-like string if backend allows it, or rethrow
                // For now, let's proceed and hope the backend handles it or we catch the createBook error
                throw new Error("Could not verify or create author. Backend might be unreachable.");
            }

            const { response } = await bookClient.createBook({
                title: book.title,
                isbn: book.isbn,
                authorId: authorId,
                quantity: book.quantity,
                publishedYear: book.publishedYear,
            });

            const newBook: Book = {
                ...book,
                id: response.id,
                author: response.author?.name || book.author,
            };

            set((state) => ({
                books: [...state.books, newBook],
                isLoading: false
            }));
        } catch (err: any) {
            set({ error: err.message || 'Failed to add book', isLoading: false });
        }
    },

    updateBook: async (id, updatedBook) => {
        // Backend Limitation: The BookService does not support UpdateBook.
        // We set a UI error to inform the user instead of fake-updating the local state.
        set({ error: "Feature Not Available: The backend does not support updating books.", isLoading: false });
    },

    deleteBook: async (id) => {
        // Backend Limitation: The BookService does not support DeleteBook.
        // We set a UI error to inform the user instead of fake-deleting the local state.
        set({ error: "Feature Not Available: The backend does not support deleting books.", isLoading: false });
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
