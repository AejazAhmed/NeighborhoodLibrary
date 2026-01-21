import grpc
from datetime import datetime, timedelta
import logging
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload, joinedload
from google.protobuf.timestamp_pb2 import Timestamp
from sqlalchemy.exc import SQLAlchemyError

from library_backend.database.models.transaction import Transaction
from library_backend.database.models.book import Book
from library_backend.database.models.member import Member
from library_backend.database.models.enums import TransactionStatus, MemberRole
from library_backend.stubs import circulation_pb2, circulation_pb2_grpc, books_pb2, members_pb2, authors_pb2, common_pb2
from library_backend.database.session import settings

logger = logging.getLogger(__name__)

class CirculationService(circulation_pb2_grpc.CirculationServiceServicer):
    def __init__(self, session_factory):
        self.session_factory = session_factory

    async def IssueBook(self, request, context):
        logger.info(f"IssueBook request for member {request.member_id} book {request.book_id}")
        
        if request.days <= 0:
            context.abort(grpc.StatusCode.INVALID_ARGUMENT, "Issue duration (days) must be positive")

        try:
            async with self.session_factory() as session:
                # Check for overdue books
                overdue_check = await session.execute(
                    select(Transaction).where(
                        Transaction.member_id == request.member_id,
                        Transaction.status.in_([TransactionStatus.ISSUED, TransactionStatus.OVERDUE]),
                        Transaction.due_date < datetime.utcnow()
                    )
                )
                if overdue_check.scalar_one_or_none():
                     context.abort(grpc.StatusCode.FAILED_PRECONDITION, "Member has overdue books. Cannot issue new book.")

                book_result = await session.execute(
                    select(Book).where(Book.id == request.book_id).with_for_update()
                )
                book = book_result.scalar_one_or_none()
                if not book or book.available <= 0:
                    context.abort(grpc.StatusCode.FAILED_PRECONDITION, "Book not available")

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
                
                logger.info(f"Book issued successfully. Transaction ID: {transaction.id}")
                return self._map_transaction_to_proto(transaction)
    
        except SQLAlchemyError as e:
            logger.error(f"Database error in IssueBook: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in IssueBook: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def ReturnBook(self, request, context):
        logger.info(f"ReturnBook request for transaction {request.transaction_id}")
        try:
            async with self.session_factory() as session:
                result = await session.execute(
                    select(Transaction).options(joinedload(Transaction.book)).where(Transaction.id == request.transaction_id)
                )
                tx = result.scalar_one_or_none()
                if not tx or tx.status != TransactionStatus.ISSUED:
                    context.abort(grpc.StatusCode.NOT_FOUND, "Active transaction not found")

                tx.return_date = datetime.utcnow()
                
                if tx.return_date < tx.issue_date:
                     context.abort(grpc.StatusCode.INVALID_ARGUMENT, "Return date cannot be before issue date")

                tx.status = TransactionStatus.RETURNED
                tx.book.available += 1
                
                if tx.return_date > tx.due_date:
                    overdue_days = (tx.return_date - tx.due_date).days
                    tx.fine = float(overdue_days * settings.FINE_PER_DAY) # Calculated via settings

                await session.commit()
                
                result = await session.execute(
                    select(Transaction)
                    .options(joinedload(Transaction.book), joinedload(Transaction.member))
                    .where(Transaction.id == tx.id)
                )
                tx = result.scalar_one()
                
                logger.info(f"Book returned successfully. Transaction ID: {tx.id}")
                return self._map_transaction_to_proto(tx)
        except SQLAlchemyError as e:
            logger.error(f"Database error in ReturnBook: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in ReturnBook: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def GetMemberHistory(self, request, context):
        try:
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
        except SQLAlchemyError as e:
            logger.error(f"Database error in GetMemberHistory: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in GetMemberHistory: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def GetOverdueLoans(self, request, context):
        try:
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
        except SQLAlchemyError as e:
            logger.error(f"Database error in GetOverdueLoans: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in GetOverdueLoans: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

    async def ListActiveTransactions(self, request, context):
        try:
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
        except SQLAlchemyError as e:
            logger.error(f"Database error in ListActiveTransactions: {e}")
            context.abort(grpc.StatusCode.INTERNAL, "Internal database error")
        except Exception as e:
            logger.error(f"Unexpected error in ListActiveTransactions: {e}")
            context.abort(grpc.StatusCode.UNKNOWN, str(e))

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
