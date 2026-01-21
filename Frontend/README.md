# Neighborhood Library - Frontend

This is the React-based frontend for the Neighborhood Library System, built with **TypeScript**, **Vite**, and **Tailwind CSS**.

## 🚀 Getting Started

### Prerequisites
- Node.js (v20 or later recommended)
- `npm` or `yarn`

### Installation
1.  **Install dependencies**:
    ```bash
    npm install
    ```
2.  **Environment Variables**:
    The app uses `VITE_GRPC_API_URL` to connect to the Envoy proxy.
    Create a `.env` file:
    ```env
    VITE_GRPC_API_URL=http://localhost:8081
    ```

### Running Locally
```bash
npm run dev
```
The application will be available at [http://localhost:5173](http://localhost:5173).

## 🏗️ Technical Details

- **gRPC Integration**: Uses `grpc-web` to communicate with the backend through an Envoy proxy.
- **State Management**: Zustand or React Context (depending on implementation).
- **Styling**: Tailwind CSS for a responsive, modern UI.

## 📦 Build for Production
```bash
npm run build
```
The production assets will be generated in the `dist/` folder, ready to be served by Nginx (as seen in the `Dockerfile`).
