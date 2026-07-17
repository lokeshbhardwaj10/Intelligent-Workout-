'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';

export default function AdminCentersPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    name: '',
    city: '',
    address: '',
    facilities: '',
    totalCapacityPerSlot: '20',
    imageUrl: '',
  });

  useEffect(() => {
    if (!authLoading && (!user || user.type !== 'admin')) {
      router.push('/auth/login');
    }
  }, [authLoading, user, router]);

  const fetchCenters = async () => {
    try {
      const response = await api.get('/centers');
      setCenters(response.data.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load centers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.type === 'admin') {
      fetchCenters();
    }
  }, [user]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        ...form,
        facilities: form.facilities.split(',').map((item) => item.trim()).filter(Boolean),
        totalCapacityPerSlot: Number(form.totalCapacityPerSlot),
      };

      await api.post('/centers', payload);
      setSuccess('Center created successfully');
      setForm({
        name: '',
        city: '',
        address: '',
        facilities: '',
        totalCapacityPerSlot: '20',
        imageUrl: '',
      });
      await fetchCenters();
    } catch (err) {
      setError(err.message || 'Unable to create center');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return <div className="min-h-screen bg-slate-100 p-8 text-sm text-slate-600">Loading admin centers...</div>;
  }

  if (!user || user.type !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Admin</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">Manage centers</h1>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
          <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Add a new center</h2>
            <div className="mt-6 grid gap-4">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Center name" className="rounded-2xl border border-slate-200 px-4 py-3" />
              <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" className="rounded-2xl border border-slate-200 px-4 py-3" />
              <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Address" className="rounded-2xl border border-slate-200 px-4 py-3" />
              <input value={form.facilities} onChange={(e) => setForm({ ...form, facilities: e.target.value })} placeholder="Facilities (comma separated)" className="rounded-2xl border border-slate-200 px-4 py-3" />
              <input required type="number" min="1" value={form.totalCapacityPerSlot} onChange={(e) => setForm({ ...form, totalCapacityPerSlot: e.target.value })} placeholder="Capacity per slot" className="rounded-2xl border border-slate-200 px-4 py-3" />
              <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="Image URL" className="rounded-2xl border border-slate-200 px-4 py-3" />
            </div>
            {error ? <div className="mt-4 rounded-2xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
            {success ? <div className="mt-4 rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div> : null}
            <button type="submit" disabled={saving} className="mt-6 rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-400">
              {saving ? 'Creating...' : 'Create center'}
            </button>
          </form>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Existing centers</h2>
            <div className="mt-6 space-y-3">
              {centers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-sm text-slate-500">No centers yet.</div>
              ) : (
                centers.map((center) => (
                  <div key={center._id} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900">{center.name}</p>
                        <p className="mt-1 text-sm text-slate-600">{center.city} · {center.address}</p>
                      </div>
                      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">Capacity {center.totalCapacityPerSlot}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
