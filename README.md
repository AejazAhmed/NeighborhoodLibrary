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

## 🛠 Project Structure

- **Frontend/**: React application with TypeScript and Tailwind CSS.
- **backend/**: Python application using gRPC, SQLAlchemy, and Poetry.
- **docker-compose.yml**: Orchestration for all services.

## 🔧 Configuration

The application is configured via environment variables in `docker-compose.yml`.

- **Database**: `neighborhood_library_db`
- **User**: `admin`
- **Password**: `admin`
