import { sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { HouseMark } from '../../components/HouseTag';
import { Button } from '../../components/ui/Button';
import { Field, FormError } from '../../components/ui/Field';
import { FullPageMessage, FullPageSpinner } from '../../components/ui/FullPage';
import { useAdminSession } from '../../hooks/useAdminSession';
import { auth } from '../../lib/auth';
import { errorCode, errorMessage } from '../../lib/errors';

export default function AdminLoginPage() {
  const session = useAdminSession();
  if (session.status === 'loading') return <FullPageSpinner />;
  if (session.status === 'admin') return <Navigate to="/admin" replace />;
  if (session.status === 'denied') {
    return (
      <FullPageMessage title="Esta conta não tem acesso ao painel">
        <p>
          Você entrou como <strong className="[overflow-wrap:anywhere]">{session.email}</strong>, mas essa conta não está
          autorizada como administradora do evento.
        </p>
        <Button onClick={() => signOut(auth())}>Sair e usar outra conta</Button>
      </FullPageMessage>
    );
  }
  if (session.status === 'error') {
    return (
      <FullPageMessage title="Não foi possível conferir seu acesso">
        <p>{session.message}</p>
        <Button onClick={() => window.location.reload()}>Tentar de novo</Button>
      </FullPageMessage>
    );
  }
  return <LoginForm />;
}

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setNotice(null);
    if (!email.trim() || !password) {
      setFailure('Preencha o e-mail e a senha.');
      return;
    }
    setBusy(true);
    setFailure(null);
    try {
      await signInWithEmailAndPassword(auth(), email.trim(), password);
      // A sessão muda e a página redireciona sozinha.
    } catch (error) {
      setFailure(errorMessage(error));
      setBusy(false);
    }
  }

  async function handleReset() {
    setFailure(null);
    setNotice(null);
    if (!email.trim()) {
      setFailure('Escreva seu e-mail acima e toque de novo em "Esqueci minha senha".');
      return;
    }
    try {
      await sendPasswordResetEmail(auth(), email.trim());
    } catch (error) {
      // Não revela se o e-mail tem conta ou não.
      if (errorCode(error) !== 'auth/user-not-found') {
        setFailure(errorMessage(error));
        return;
      }
    }
    setNotice('Se este e-mail tiver uma conta, você vai receber um link para criar outra senha.');
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
      <HouseMark className="w-10" />
      <h1 className="font-display mt-5 text-3xl">Painel dos anfitriões</h1>
      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <Field label="E-mail">
          {(control) => (
            <input
              {...control}
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="campo"
            />
          )}
        </Field>
        <Field label="Senha">
          {(control) => (
            <input
              {...control}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="campo"
            />
          )}
        </Field>
        <FormError>{failure}</FormError>
        {notice && <p role="status" className="bg-salvia-100 rounded-lg px-4 py-3">{notice}</p>}
        <Button type="submit" busy={busy} className="w-full">
          Entrar
        </Button>
      </form>
      <Button variant="quiet" className="mt-2" onClick={handleReset}>
        Esqueci minha senha
      </Button>
      <Link to="/" className="mt-6 inline-flex min-h-11 items-center justify-center underline underline-offset-4">
        Ir para a lista de presentes
      </Link>
    </main>
  );
}
