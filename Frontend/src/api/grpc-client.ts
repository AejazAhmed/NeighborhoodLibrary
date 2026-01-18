import { GrpcWebFetchTransport } from "@protobuf-ts/grpcweb-transport";

// The base URL for the gRPC-Web proxy (e.g., Envoy or a service mesh)
// In a development environment, this usually points to the proxy port.
const GRP_BASE_URL = import.meta.env.VITE_GRPC_API_URL || "";

export const transport = new GrpcWebFetchTransport({
    baseUrl: GRP_BASE_URL,
});

import { BookServiceClient } from "../stubs/books.client";
import { MemberServiceClient } from "../stubs/members.client";

export const bookClient = new BookServiceClient(transport);
export const memberClient = new MemberServiceClient(transport);
