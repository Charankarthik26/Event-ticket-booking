import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <Link to="/" className="text-xl font-extrabold tracking-tight text-indigo-700">
          EventPass
        </Link>

        {user ? (
          <div className="flex flex-wrap items-center gap-4 text-sm font-medium">
            <NavLink to="/events">Discover events</NavLink>

            <NavLink to="/bookings">My Bookings</NavLink>

            {user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}

            <span className="text-slate-500">Hi, {user.name}</span>

            <button className="btn-secondary" onClick={logout}>
              Log out
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-4 text-sm">
            <Link to="/login">Sign in</Link>

            <Link to="/register" className="btn-primary">
              Register
            </Link>
          </div>
        )}
      </nav>
    </header>
  );
}
