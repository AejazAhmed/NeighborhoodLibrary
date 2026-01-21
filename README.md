# Neighborhood Library System

A modern, full-stack library management system featuring a **Python gRPC Backend**, a **React Frontend**, and an **Envoy Proxy** to bridge the two.

## 🏗️ Architecture

The system is built with a microservices-oriented approach, using gRPC for efficient communication.

```mermaid
graph TD
    User([User Browser]) -->|HTTP/gRPC-Web| Envoy[Envoy Proxy :8081]
    Envoy -->|gRPC| Backend[Python Backend :50051]
    Backend -->|Async SQLAlchemy| Postgres[(PostgreSQL DB)]
    Frontend[React App :80] -->|Served by Nginx| User
```

### Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS. Communication via `grpc-web`.
- **Backend**: Python 3.12, gRPC, SQLAlchemy (Async), PostgreSQL, Poetry.
- **Infrastructure**: Envoy Proxy (transcoding gRPC-Web to gRPC), Docker Compose.

---

## 🚀 Getting Started (Docker)

The fastest way to get the entire system up and running is using **Docker Compose**.

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) & Docker Compose installed.

### Run Instructions
1.  **Clone and Start**:
    ```bash
    docker-compose up --build
    ```
2.  **Access the Application**:
    - **Frontend**: [http://localhost](http://localhost)
    - **Envoy Admin**: [http://localhost:9902](http://localhost:9902)
    - **Postgres**: `localhost:5433` (Admin: `admin`, Pass: `admin`)

3.  **Reset Services**:
    ```bash
    docker-compose down -v  # Stops services and wipes the database
    ```

---

## 🧪 Core Functionality Test

Verify the system by performing these common library operations:

1.  **Catalog Management**: Navigate to **Books** to add new titles and authors.
2.  **Member Registration**: Use the **Members** tab to register new library patrons.
3.  **Circulation Flow**: 
    - Go to **Circulation** -> **Issue New Book**.
    - Select a member and a book.
    - Confirm the loan.
    - Return the book from the "Active Loans" dashboard.

---

## 🛠️ Local Development Setup

If you wish to run the services individually for development:

### 1. Backend Setup
1.  Navigate to `backend/`.
2.  **Install Dependencies**: `poetry install`
3.  **Configure Environment**: Create a `.env` file (see `backend/README.md` for details).
4.  **Database Migrations**:
    ```bash
    poetry run alembic upgrade head
    ```
5.  **Start Server**:
    ```bash
    poetry run python library_backend/main.py
    ```

### 2. Frontend Setup
1.  Navigate to `Frontend/`.
2.  **Install Dependencies**: `npm install`
3.  **Start Dev Server**:
    ```bash
    npm run dev
    ```
    *Note: The frontend expects the Envoy Proxy to be running at port 8081.*

---

## 📂 Project Structure

```text
.
├── Frontend/             # React + Vite application
├── backend/              # Python gRPC service
│   ├── library_backend/  # Logic & implementation
│   ├── proto/            # gRPC (.proto) definitions
│   └── migrations/       # Alembic db migrations
├── docker-compose.yml    # Main orchestration file
└── README.md             # This file
```

---

## 🔌 API Definitions

The API is defined using Protocol Buffers in `backend/proto/`.
- `authors.proto`: Author CRUD operations.
- `books.proto`: Book management.
- `members.proto`: Member registration and lookup.
- `circulation.proto`: Issuing and returning books.

---

## 🛠 Troubleshooting

- **gRPC Connection Errors**: Ensure the `envoy` container is running; it is required for the browser to communicate with the gRPC backend.
- **Port Conflicts**: Ensure ports `80`, `8081`, `5433`, and `50052` are available on your host machine.
- **Database Connection**: If the backend fails to start, verify that the `db` service is healthy and common environment variables match.
