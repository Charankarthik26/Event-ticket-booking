import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register, user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/events" replace />;
  }

  function update(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setError('');

    try {
      await register(form);
      navigate('/login');
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-intro">
        <p className="eyebrow">MAKE EVERY MOMENT COUNT</p>

        <h2 className="text-4xl font-bold">Great experiences start here.</h2>

        <p className="mt-5 text-indigo-100">
          Join EventPass and discover your next favourite event.
        </p>
      </div>

      <div className="panel p-8">
        <h1 className="text-3xl font-bold">Create account</h1>

        <p className="mt-2 text-slate-500">Register to start booking events.</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}

          <label>
            Name
            <input name="name" value={form.name} onChange={update} autoComplete="name" required />
          </label>

          <label>
            Email
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={update}
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={update}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>

          <p className="text-xs text-slate-500">Use at least 8 characters.</p>

          <button className="btn-primary w-full" disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-indigo-700">
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
