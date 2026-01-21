import { CirculationServiceClient } from "../stubs/circulation.client";
import { transport } from "../api/grpc-client";
import { IssueBookRequest, ReturnBookRequest } from "../stubs/circulation";
import { type Transaction, TransactionStatus } from "../types";
import { IdRequest, TransactionStatus as GrpcTransactionStatus } from "../stubs/common";
import { Empty } from "../stubs/google/protobuf/empty";

export class CirculationService {
    private client: CirculationServiceClient;

    constructor() {
        this.client = new CirculationServiceClient(transport);
    }

    private mapProtoToDomain(proto: any): Transaction {
        const toDate = (ts: any) => {
            if (!ts) return new Date();
            if (ts.toDate) return ts.toDate();
            if (typeof ts === 'object' && 'seconds' in ts) return new Date(Number(ts.seconds) * 1000);
            return new Date(ts);
        };

        return {
            id: proto.id,
            bookId: proto.bookId,
            memberId: proto.memberId,
            issueDate: toDate(proto.issueDate),
            dueDate: toDate(proto.dueDate),
            returnDate: proto.returnDate ? toDate(proto.returnDate) : undefined,
            status: (proto.status !== undefined && GrpcTransactionStatus[proto.status])
                ? (
                    proto.status === GrpcTransactionStatus.ISSUED ? TransactionStatus.Issued :
                        proto.status === GrpcTransactionStatus.RETURNED ? TransactionStatus.Returned :
                            proto.status === GrpcTransactionStatus.OVERDUE ? TransactionStatus.Overdue :
                                TransactionStatus.Issued
                )
                : TransactionStatus.Issued,
            fine: proto.fine,
        };
    }

    async issueBook(request: IssueBookRequest): Promise<Transaction> {
        const { response } = await this.client.issueBook(request);
        return this.mapProtoToDomain(response);
    }

    async returnBook(request: ReturnBookRequest): Promise<Transaction> {
        const { response } = await this.client.returnBook(request);
        return this.mapProtoToDomain(response);
    }

    async listActiveTransactions(): Promise<Transaction[]> {
        const { response } = await this.client.listActiveTransactions(Empty);
        return (response.transactions || []).map(t => this.mapProtoToDomain(t));
    }

    async getMemberHistory(request: IdRequest): Promise<Transaction[]> {
        const { response } = await this.client.getMemberHistory(request);
        return (response.transactions || []).map(t => this.mapProtoToDomain(t));
    }
}

export const circulationService = new CirculationService();
