import { Component, lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Button } from './components/ui/Button';
import { FullPageMessage, FullPageSpinner } from './components/ui/FullPage';
import { PublicPage } from './features/public/PublicPage';
import { isConfigured } from './lib/firebase';

const AdminLoginPage = lazy(() => import('./features/admin/AdminLoginPage'));
const AdminPage = lazy(() => import('./features/admin/AdminPage'));

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <FullPageMessage title="A página não carregou direito">
        <p>Atualize para tentar de novo. As reservas já feitas continuam salvas.</p>
        <Button onClick={() => window.location.reload()}>Atualizar a página</Button>
      </FullPageMessage>
    );
  }
}

export function App() {
  if (!isConfigured) {
    return (
      <FullPageMessage title="Falta conectar o Firebase">
        <p>
          Preencha as variáveis de <code>.env.example</code> em um arquivo <code>.env.local</code> (ou nas
          configurações da Vercel) e gere o site de novo. Para testar sem uma conta, use <code>npm run demo</code>.
        </p>
      </FullPageMessage>
    );
  }
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<FullPageSpinner />}>
          <Routes>
            <Route path="/" element={<PublicPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
