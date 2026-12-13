import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/events" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setLoading(true);

    try {
      await login({ email, password });
      navigate('/events');
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-intro">
        <p className="eyebrow">YOUR NEXT EXPERIENCE AWAITS</p>

        <h2 className="text-4xl font-bold leading-tight sm:text-5xl">
          Discover. Book. Experience.
        </h2>

        <p className="mt-5 max-w-md text-indigo-100">
          Find exciting events, reserve your tickets and manage every booking in one place.
        </p>
      </div>

      <div className="panel p-8">
        <h1 className="text-3xl font-bold">Sign in</h1>

        <p className="mt-2 text-slate-500">Welcome back to EventPass.</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}

          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          <button className="btn-primary w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          New to EventPass?{' '}
          <Link to="/register" className="font-semibold text-indigo-700">
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}
