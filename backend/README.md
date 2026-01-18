# Library Management System - gRPC Backend

## 🏗️ Architecture
- **gRPC**: Domain-driven API design with separate protobuf definitions.
- **Database**: Async SQLAlchemy with PostgreSQL.
- **Migrations**: Alembic for schema versioning.

## 📁 Project Structure
- `proto/`: Domain-specific `.proto` files.
- `library_backend/`:
    - `database/`: Models (Author, Book, Member, Transaction) and session setup.
    - `services/`: gRPC service implementations.
    - `stubs/`: Generated Python code from protos.
    - `main.py`: gRPC server entry point.
- `migrations/`: Alembic migration history.

## 🚀 Getting Started

### 1. Prerequisites
- Python 3.10+
- Poetry
- PostgreSQL (running on localhost)

### 2. Configuration
Create a `.env` file in the `backend/` directory:
```env
POSTGRES_USER=admin
POSTGRES_PASSWORD=your_password
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=library_db
```

### 3. Installation
```bash
poetry install
```

### 4. Database Migrations
Synchronize your database schema:
```bash
poetry run alembic upgrade head
```

### 5. Start the Server
```bash
poetry run python library_backend/main.py
```

The gRPC server will start on `[::]:50051`.
