import { AuthorServiceClient } from "../stubs/authors.client";
import { transport } from "../api/grpc-client";
import { CreateAuthorRequest } from "../stubs/authors";
import { Empty } from "../stubs/google/protobuf/empty";
import type { Author } from "../types";

export class AuthorService {
    private client: AuthorServiceClient;

    constructor() {
        this.client = new AuthorServiceClient(transport);
    }

    private mapProtoToDomain(protoAuthor: any): Author {
        return {
            id: protoAuthor.id,
            name: protoAuthor.name,
            biography: protoAuthor.biography,
            nationality: protoAuthor.nationality,
        };
    }

    async listAuthors(): Promise<Author[]> {
        const { response } = await this.client.listAuthors(Empty);
        return (response.authors || []).map(a => this.mapProtoToDomain(a));
    }

    async createAuthor(request: CreateAuthorRequest): Promise<Author> {
        const { response } = await this.client.createAuthor(request);
        return this.mapProtoToDomain(response);
    }
}

export const authorService = new AuthorService();
