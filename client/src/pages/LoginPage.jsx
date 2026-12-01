import { useState, useEffect } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthShell, { Field, FormError, PasswordField } from '../components/AuthShell';

export default function LoginPage() {
  useEffect(() => {
    document.title = 'Log in · MoneyVerse';
  }, []);
  const { user, loading, isFirebaseConfigured, missingFirebaseEnvVars, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && user) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'We couldn’t log you in. Try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Welcome Back"
      subtitle="Log in to pick up your year where you left it."
      swap={
        <Link to="/signup" className="btn btn-secondary btn-sm">
          Sign up
        </Link>
      }
      footer={
        <>
          New here?{' '}
          <Link to="/signup" className="font-medium text-ink underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      {!isFirebaseConfigured && (
        <div className="mb-5">
          <FormError>
            Sign-in isn’t connected yet: Firebase settings are missing from client/.env.
          </FormError>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field
          label="Email"
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <PasswordField
          label="Password"
          id="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
        <FormError>{error}</FormError>
        <button type="submit" disabled={submitting || !isFirebaseConfigured} className="btn btn-primary w-full pr-5">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitting ? 'Logging in…' : 'Log in'}
          {!submitting && (
            <span className="chip-arrow">
              <ArrowRight className="h-4 w-4" />
            </span>
          )}
        </button>
      </form>
    </AuthShell>
  );
}
