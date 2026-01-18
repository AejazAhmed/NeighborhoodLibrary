import grpc
from datetime import datetime, timedelta
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload, joinedload
from google.protobuf.timestamp_pb2 import Timestamp

from library_backend.database.models.transaction import Transaction
from library_backend.database.models.book import Book
from library_backend.database.models.member import Member
from library_backend.database.models.enums import TransactionStatus, MemberRole
from library_backend.stubs import circulation_pb2, circulation_pb2_grpc, books_pb2, members_pb2, authors_pb2, common_pb2

class CirculationService(circulation_pb2_grpc.CirculationServiceServicer):
    def __init__(self, session_factory):
        self.session_factory = session_factory

    async def IssueBook(self, request, context):
        async with self.session_factory() as session:
            # Check availability
            book_result = await session.execute(select(Book).where(Book.id == request.book_id))
            book = book_result.scalar_one_or_none()
            if not book or book.available <= 0:
                context.abort(grpc.StatusCode.FAILED_PRECONDITION, "Book not available")

            # Check member
            member_result = await session.execute(select(Member).where(Member.id == request.member_id))
            if not member_result.scalar_one_or_none():
                context.abort(grpc.StatusCode.NOT_FOUND, "Member not found")

            due_date = datetime.utcnow() + timedelta(days=request.days)
            transaction = Transaction(
                book_id=request.book_id,
                member_id=request.member_id,
                due_date=due_date,
                status=TransactionStatus.ISSUED
            )
            
            book.available -= 1
            session.add(transaction)
            await session.commit()
            
            result = await session.execute(
                select(Transaction)
                .options(joinedload(Transaction.book), joinedload(Transaction.member))
                .where(Transaction.id == transaction.id)
            )
            transaction = result.scalar_one()
            
            return self._map_transaction_to_proto(transaction)

    async def ReturnBook(self, request, context):
        async with self.session_factory() as session:
            result = await session.execute(
                select(Transaction).options(joinedload(Transaction.book)).where(Transaction.id == request.transaction_id)
            )
            tx = result.scalar_one_or_none()
            if not tx or tx.status != TransactionStatus.ISSUED:
                context.abort(grpc.StatusCode.NOT_FOUND, "Active transaction not found")

            tx.return_date = datetime.utcnow()
            tx.status = TransactionStatus.RETURNED
            tx.book.available += 1
            
            if tx.return_date > tx.due_date:
                overdue_days = (tx.return_date - tx.due_date).days
                tx.fine = float(overdue_days * 1.0)

            await session.commit()
            await session.commit()
            

            result = await session.execute(
                select(Transaction)
                .options(joinedload(Transaction.book), joinedload(Transaction.member))
                .where(Transaction.id == tx.id)
            )
            tx = result.scalar_one()
            
            return self._map_transaction_to_proto(tx)

    async def GetMemberHistory(self, request, context):
        async with self.session_factory() as session:
            result = await session.execute(
                select(Transaction)
                .options(joinedload(Transaction.book).joinedload(Book.author), joinedload(Transaction.member))
                .where(Transaction.member_id == request.id)
            )
            txs = result.scalars().all()
            return circulation_pb2.TransactionList(
                transactions=[self._map_transaction_to_proto(tx) for tx in txs]
            )

    async def GetOverdueLoans(self, request, context):
        async with self.session_factory() as session:
            now = datetime.utcnow()
            result = await session.execute(
                select(Transaction)
                .options(joinedload(Transaction.book), joinedload(Transaction.member))
                .where(Transaction.status == TransactionStatus.ISSUED, Transaction.due_date < now)
            )
            txs = result.scalars().all()
            return circulation_pb2.TransactionList(
                transactions=[self._map_transaction_to_proto(tx) for tx in txs]
            )

    async def ListActiveTransactions(self, request, context):
        async with self.session_factory() as session:

            result = await session.execute(
                select(Transaction)
                .options(joinedload(Transaction.book), joinedload(Transaction.member))
                .where(Transaction.status.in_([TransactionStatus.ISSUED, TransactionStatus.OVERDUE]))
            )
            txs = result.scalars().all()
            return circulation_pb2.TransactionList(
                transactions=[self._map_transaction_to_proto(tx) for tx in txs]
            )

    def _map_transaction_to_proto(self, tx):
        issue_ts = Timestamp()
        issue_ts.FromDatetime(tx.issue_date)
        
        due_ts = Timestamp()
        due_ts.FromDatetime(tx.due_date)
        
        ret_ts = Timestamp()
        if tx.return_date:
            ret_ts.FromDatetime(tx.return_date)

        status_map = {
            TransactionStatus.ISSUED: common_pb2.ISSUED,
            TransactionStatus.RETURNED: common_pb2.RETURNED,
            TransactionStatus.OVERDUE: common_pb2.OVERDUE
        }

        
        book_proto = None
        if hasattr(tx, 'book') and tx.book:
            book_proto = books_pb2.Book(
                id=tx.book.id,
                title=tx.book.title,
                isbn=tx.book.isbn,
                available=tx.book.available
            )

        member_proto = None
        if hasattr(tx, 'member') and tx.member:
            member_proto = members_pb2.Member(
                id=tx.member.id,
                name=tx.member.name,
                email=tx.member.email
            )

        return circulation_pb2.Transaction(
            id=tx.id,
            book_id=tx.book_id,
            member_id=tx.member_id,
            issue_date=issue_ts,
            due_date=due_ts,
            return_date=ret_ts if tx.return_date else None,
            status=status_map.get(tx.status, common_pb2.ISSUED),
            fine=tx.fine,
            book=book_proto,
            member=member_proto
        )
