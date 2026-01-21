import { BrowserRouter as Router, useRoutes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { routes } from './routes/routes';
import { ToastProvider } from './components/common/Toast';
import { ErrorBoundary } from './components/common/ErrorBoundary';

function AppRoutes() {
  const element = useRoutes(routes);
  return element;
}

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <Router>
          <Layout>
            <AppRoutes />
          </Layout>
        </Router>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
