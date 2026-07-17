'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';

const userTypeStyles = {
  normal: 'bg-slate-100 text-slate-800',
  vip: 'bg-amber-100 text-amber-800',
  admin: 'bg-slate-900 text-white',
};

export default function AdminUsersPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [upgrading, setUpgrading] = useState('');
  const [filters, setFilters] = useState({ type: '', page: 1, limit: 10 });
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  useEffect(() => {
    if (!authLoading && (!user || user.type !== 'admin')) {
      router.push('/auth/login');
    }
  }, [authLoading, user, router]);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.type) params.append('type', filters.type);
      params.append('page', filters.page);
      params.append('limit', filters.limit);

      const response = await api.get(`/admin/users?${params.toString()}`);
      setUsers(response.data.data || []);
      if (response.data.pagination) {
        setPagination(response.data.pagination);
      }
    } catch (err) {
      setError(err.message || 'Unable to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.type === 'admin') {
      fetchUsers();
    }
  }, [user, filters]);

  const handleUpgradeVIP = async (userId) => {
    setUpgrading(userId);
    try {
      await api.patch(`/admin/users/${userId}/upgrade-vip`);
      await fetchUsers();
    } catch (err) {
      setError(err.message || 'Unable to upgrade user');
    } finally {
      setUpgrading('');
    }
  };

  if (authLoading || loading) {
    return <div className="min-h-screen bg-slate-100 p-8 text-sm text-slate-600">Loading users...</div>;
  }

  if (!user || user.type !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Admin</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">All users</h1>
          <p className="mt-2 text-sm text-slate-600">Manage platform users and memberships.</p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-wrap gap-4">
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })}
              className="rounded-2xl border border-slate-200 px-4 py-2 text-sm"
            >
              <option value="">All types</option>
              <option value="normal">Normal</option>
              <option value="vip">VIP</option>
              <option value="admin">Admin</option>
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
          ) : users.length === 0 ? (
            <div className="text-center text-sm text-slate-600">No users found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase text-slate-600">
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Bookings</th>
                    <th className="px-4 py-3">Membership</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id} className="border-b border-slate-200 text-sm">
                      <td className="px-4 py-3">{u.name}</td>
                      <td className="px-4 py-3">{u.email}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${userTypeStyles[u.type]}`}>
                          {u.type}
                        </span>
                      </td>
                      <td className="px-4 py-3">{u.bookingCount || 0}</td>
                      <td className="px-4 py-3">
                        {u.membershipExpiry ? new Date(u.membershipExpiry).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-4 py-3">
                        {u.type !== 'vip' && u.type !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => handleUpgradeVIP(u._id)}
                            disabled={upgrading === u._id}
                            className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {upgrading === u._id ? 'Upgrading...' : 'Upgrade to VIP'}
                          </button>
                        )}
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
