'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';

const statusStyles = {
  confirmed: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
  expired: 'bg-slate-100 text-slate-800',
  completed: 'bg-sky-100 text-sky-800',
};

export default function AdminBookingsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ status: '', centerId: '', page: 1, limit: 10 });
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  useEffect(() => {
    if (!authLoading && (!user || user.type !== 'admin')) {
      router.push('/auth/login');
    }
  }, [authLoading, user, router]);

  const fetchBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.centerId) params.append('centerId', filters.centerId);
      params.append('page', filters.page);
      params.append('limit', filters.limit);

      const response = await api.get(`/admin/bookings?${params.toString()}`);
      setBookings(response.data.data || []);
      if (response.data.pagination) {
        setPagination(response.data.pagination);
      }
    } catch (err) {
      setError(err.message || 'Unable to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.type === 'admin') {
      fetchBookings();
    }
  }, [user, filters]);

  if (authLoading || loading) {
    return <div className="min-h-screen bg-slate-100 p-8 text-sm text-slate-600">Loading bookings...</div>;
  }

  if (!user || user.type !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Admin</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">All bookings</h1>
          <p className="mt-2 text-sm text-slate-600">View and manage all bookings across the platform.</p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-wrap gap-4">
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
              className="rounded-2xl border border-slate-200 px-4 py-2 text-sm"
            >
              <option value="">All statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
              <option value="completed">Completed</option>
            </select>

            <select
              value={filters.limit}
              onChange={(e) => setFilters({ ...filters, limit: Number(e.target.value), page: 1 })}
              className="rounded-2xl border border-slate-200 px-4 py-2 text-sm"
            >
              <option value="10">10 per page</option>
              <option value="25">25 per page</option>
              <option value="50">50 per page</option>
            </select>
          </div>

          {error && <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

          {loading ? (
            <div className="text-center text-sm text-slate-600">Loading...</div>
          ) : bookings.length === 0 ? (
            <div className="text-center text-sm text-slate-600">No bookings found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase text-slate-600">
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Center</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((booking) => (
                    <tr key={booking._id} className="border-b border-slate-200 text-sm">
                      <td className="px-4 py-3">{booking.userId?.name || 'Unknown'}</td>
                      <td className="px-4 py-3">{booking.centerId?.name || 'Unknown'}</td>
                      <td className="px-4 py-3">{new Date(booking.date).toLocaleDateString()}</td>
                      <td className="px-4 py-3">{booking.slotStartTime} - {booking.slotEndTime}</td>
                      <td className="px-4 py-3">₹{booking.pricePaid}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusStyles[booking.status] || 'bg-slate-100 text-slate-800'}`}>
                          {booking.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between text-sm">
              <p className="text-slate-600">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, page: Math.max(1, filters.page - 1) })}
                  disabled={filters.page === 1}
                  className="rounded-full border border-slate-200 px-3 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, page: Math.min(pagination.totalPages, filters.page + 1) })}
                  disabled={filters.page >= pagination.totalPages}
                  className="rounded-full border border-slate-200 px-3 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
