'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';

export default function AdminSlotsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [centers, setCenters] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    centerId: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '06:00',
    endTime: '07:00',
    capacity: '20',
    type: 'normal',
    basePrice: '500',
  });

  useEffect(() => {
    if (!authLoading && (!user || user.type !== 'admin')) {
      router.push('/auth/login');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    const fetchCenters = async () => {
      try {
        const response = await api.get('/centers');
        setCenters(response.data.data || []);
        if (response.data.data?.[0]?._id) {
          setForm((prev) => ({ ...prev, centerId: response.data.data[0]._id }));
        }
      } catch (err) {
        setError(err.message || 'Unable to load centers');
      }
    };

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
      await api.post('/slots', {
        ...form,
        capacity: Number(form.capacity),
        basePrice: Number(form.basePrice),
      });
      setSuccess('Slot created successfully');
    } catch (err) {
      setError(err.message || 'Unable to create slot');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return <div className="min-h-screen bg-slate-100 p-8 text-sm text-slate-600">Loading admin slots...</div>;
  }

  if (!user || user.type !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Admin</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">Create slots</h1>

        <form onSubmit={handleSubmit} className="mt-8 grid gap-4 md:grid-cols-2">
          <select required value={form.centerId} onChange={(e) => setForm({ ...form, centerId: e.target.value })} className="rounded-2xl border border-slate-200 px-4 py-3">
            <option value="">Select a center</option>
            {centers.map((center) => (
              <option key={center._id} value={center._id}>{center.name}</option>
            ))}
          </select>
          <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="rounded-2xl border border-slate-200 px-4 py-3" />
          <input required type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="rounded-2xl border border-slate-200 px-4 py-3" />
          <input required type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="rounded-2xl border border-slate-200 px-4 py-3" />
          <input required type="number" min="1" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className="rounded-2xl border border-slate-200 px-4 py-3" />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="rounded-2xl border border-slate-200 px-4 py-3">
            <option value="normal">Normal</option>
            <option value="premium">Premium</option>
          </select>
          <input required type="number" min="1" value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} className="rounded-2xl border border-slate-200 px-4 py-3" />
          <button type="submit" disabled={saving} className="rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-400">
            {saving ? 'Creating...' : 'Create slot'}
          </button>
        </form>

        {error ? <div className="mt-6 rounded-2xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
        {success ? <div className="mt-6 rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div> : null}
      </div>
    </div>
  );
}
