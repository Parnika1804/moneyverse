import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthShell, { FormError } from '../components/AuthShell';

export default function LogoutPage() {
  useEffect(() => {
    document.title = 'Signed out · MoneyVerse';
  }, []);
  const { logout } = useAuth();
  const [status, setStatus] = useState('signing-out');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    logout()
      .then(() => {
        if (active) setStatus('signed-out');
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || 'We couldn’t sign you out. Try again in a moment.');
          setStatus('error');
        }
      });
    return () => {
      active = false;
    };
  }, [logout]);

  const title =
    status === 'signing-out' ? 'Signing You Out…' : status === 'error' ? 'That Didn’t Work' : 'You’re Signed Out';

  return (
    <AuthShell title={title} stamp={status === 'signed-out' ? 'Saved' : null} subtitle={status === 'signed-out' ? 'Your years and shops are saved for next time.' : undefined}>
      {status === 'signing-out' && (
        <p className="flex items-center gap-2.5 text-[1rem] text-ink-2">
          <Loader2 className="h-4 w-4 animate-spin" /> One moment.
        </p>
      )}
      {status === 'error' && <FormError>{error}</FormError>}
      {status !== 'signing-out' && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Link to="/login" className="btn btn-primary pr-5">
            Log in again
            <span className="chip-arrow">
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
          <Link to="/" className="btn btn-ghost">
            Back to home
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
