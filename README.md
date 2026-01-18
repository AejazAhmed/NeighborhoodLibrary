# Neighborhood Library System

A neighborhood library management system with a Python gRPC Backend, React Frontend, and Envoy Proxy.

## 🚀 Getting Started with Docker

The easiest way to run the application is using Docker Compose.

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) installed on your machine.

### Running the Application

1.  **Start the services**:
    ```bash
    docker-compose up --build
    ```

    This command will build the images and start the following services:
    - **Frontend**: [http://localhost](http://localhost)
    - **Backend**: Port 50051 (mapped to 50052 locally)
    - **Envoy**: Port 8081 (mapped from 8080)
    - **Postgres**: Port 5433 (mapped from 5432)

2.  **Access the App**:
    Open your browser and navigate to [http://localhost](http://localhost).

3.  **Stop the services**:
    ```bash
    docker-compose down
    ```
    To stop and remove data volumes (reset database):
    ```bash
    docker-compose down -v
    ```

## 🧪 Quick Feature Test

Once the application is running at [http://localhost](http://localhost), follow these steps to verify core functionality:

1.  **Add a Book**:
    *   Navigate to the **Books** tab.
    *   Click **Add New Book**.
    *   Enter details (e.g., Title: "The Great Gatsby", ISBN: "12345", Quantity: 5).
    *   *Tip*: Click the **+** button next to the Author dropdown to add a new author (e.g., "F. Scott Fitzgerald") on the fly.
    *   Click **Add Book**.

2.  **Register a Member**:
    *   Navigate to the **Members** tab.
    *   Click **Add New Member**.
    *   Enter details (e.g., Name: "Alice Smith", Email: "alice@example.com").
    *   Click **Register Member**.

3.  **Issue a Book (Circulation)**:
    *   Navigate to the **Circulation** tab.
    *   Click **Issue New Book**.
    *   Select the **Member** (Alice Smith) and **Book** (The Great Gatsby) you just created.
    *   Click **Confirm Loan Initiation**.
    *   Verify the loan appears in the "Active Loans" list.

4.  **Return a Book**:
    *   In the **Circulation** tab, find the active loan.
    *   Click the **Return** button.
    *   Confirm the return to complete the cycle.

## 🛠 Project Structure

- **Frontend/**: React application with TypeScript and Tailwind CSS.
- **backend/**: Python application using gRPC, SQLAlchemy, and Poetry.
- **docker-compose.yml**: Orchestration for all services.

## 🔧 Configuration

The application is configured via environment variables in `docker-compose.yml`.

- **Database**: `neighborhood_library_db`
- **User**: `admin`
- **Password**: `admin`



