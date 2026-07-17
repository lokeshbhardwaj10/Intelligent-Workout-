'use client';

import Link from 'next/link';
import { useAuth } from '../context/AuthContext';

const links = [
  { href: '/centers', label: 'Centers' },
  { href: '/bookings', label: 'Bookings' },
];

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 to-slate-700 text-lg font-semibold text-white shadow-lg shadow-slate-900/15">
            F
          </div>
          <div>
            <p className="text-lg font-semibold tracking-tight text-slate-900">FlipFit+</p>
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-500">Smarter workouts</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-medium text-slate-600 transition hover:text-slate-900">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link href="/bookings" className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
                {user.name}
              </Link>
              {user.type === 'admin' ? (
                <Link href="/admin/dashboard" className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
                  Admin
                </Link>
              ) : null}
              <button type="button" onClick={logout} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-700">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
                Log in
              </Link>
              <Link href="/auth/register" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-700">
                Join now
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
