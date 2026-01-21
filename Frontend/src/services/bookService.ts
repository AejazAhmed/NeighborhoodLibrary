import { BookServiceClient } from "../stubs/books.client";
import { transport } from "../api/grpc-client";
import { CreateBookRequest, UpdateBookRequest } from "../stubs/books";
import { Empty } from "../stubs/google/protobuf/empty";
import { IdRequest } from "../stubs/common";
import { type Book, Category } from "../types";

export class BookService {
    private client: BookServiceClient;

    constructor() {
        this.client = new BookServiceClient(transport);
    }

    private mapProtoToDomain(protoBook: any): Book {
        return {
            id: protoBook.id,
            title: protoBook.title,
            author: protoBook.author?.name || 'Unknown Author',
            authorId: protoBook.authorId,
            isbn: protoBook.isbn,
            category: (protoBook.category as Category) || Category.Fiction,
            quantity: protoBook.quantity,
            available: protoBook.available,
            publishedYear: protoBook.publishedYear,
            description: protoBook.description,
            coverImage: protoBook.coverImage,
        };
    }

    async listBooks(request: Empty = {}): Promise<Book[]> {
        const { response } = await this.client.listBooks(request);
        return (response.books || []).map(b => this.mapProtoToDomain(b));
    }

    async createBook(request: CreateBookRequest): Promise<Book> {
        const { response } = await this.client.createBook(request);
        return this.mapProtoToDomain(response);
    }

    async updateBook(request: UpdateBookRequest): Promise<Book> {
        const { response } = await this.client.updateBook(request);
        return this.mapProtoToDomain(response);
    }

    async deleteBook(request: IdRequest): Promise<void> {
        await this.client.deleteBook(request);
    }

    async getBook(id: string): Promise<Book> {
        // Fallback or implementation if proto supports it
        const { response } = await this.client.listBooks({});
        const found = response.books.find(b => b.id === id);
        if (!found) throw new Error(`Book with id ${id} not found`);
        return this.mapProtoToDomain(found);
    }
}

export const bookService = new BookService();
