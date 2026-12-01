import { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthShell, { Field, FormError, PasswordField } from '../components/AuthShell';

export default function SignupPage() {
  useEffect(() => {
    document.title = 'Sign up · MoneyVerse';
  }, []);
  const { user, loading, isFirebaseConfigured, missingFirebaseEnvVars, signup } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (displayName.trim().length < 2) {
      setError('Enter your name, at least 2 letters.');
      return;
    }
    if (password.length < 6) {
      setError('Use a password with at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The two passwords don’t match.');
      return;
    }
    setSubmitting(true);
    try {
      await signup({ displayName, email, password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'We couldn’t create your account. Try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Start Your Year"
      subtitle="₹30,000 of virtual money a month. Lose it all if you like."
      swap={
        <Link to="/login" className="btn btn-secondary btn-sm">
          Log in
        </Link>
      }
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-ink underline underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      {!isFirebaseConfigured && (
        <div className="mb-5">
          <FormError>
            Sign-up isn’t connected yet: Firebase settings are missing from client/.env.
          </FormError>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <Field
          label={<>Your name <span className="font-normal text-muted">· on the leaderboard</span></>}
          id="name"
          autoComplete="name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          required
        />
        <Field
          label="Email"
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <div className="grid gap-3.5 sm:grid-cols-2">
        <PasswordField
          label={<>Password <span className="font-normal text-muted">· 6+</span></>}
          id="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
        />
        <PasswordField
          label="Repeat it"
          id="confirm"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
        />
        </div>
        <FormError>{error}</FormError>
        <button type="submit" disabled={submitting || !isFirebaseConfigured} className="btn btn-primary w-full pr-5">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitting ? 'Creating your account…' : 'Create account'}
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
