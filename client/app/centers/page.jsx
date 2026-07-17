'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '../../lib/api';

export default function CentersPage() {
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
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

    fetchCenters();
  }, []);

  return (
    <div className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 rounded-[2rem] border border-slate-200/80 bg-white/85 p-8 shadow-[0_20px_60px_rgba(15,23,42,0.05)] backdrop-blur">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Find a gym</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">Available centers</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">Explore gyms near you, compare facilities, and jump straight into live slot booking.</p>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-48 animate-pulse rounded-[1.5rem] border border-slate-200 bg-slate-200/70" />
            ))}
          </div>
        ) : null}

        {error ? <div className="rounded-[1.25rem] border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div> : null}

        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {centers.map((center) => (
            <div key={center._id} className="rounded-[1.5rem] border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">{center.name}</h2>
                  <p className="mt-2 text-sm text-slate-600">{center.city}</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">Open</span>
              </div>
              <p className="mt-4 text-sm leading-7 text-slate-600">{center.address}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(center.facilities || []).slice(0, 4).map((facility) => (
                  <span key={facility} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">{facility}</span>
                ))}
              </div>
              <Link href={`/centers/${center._id}/slots`} className="mt-6 inline-flex items-center rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700">
                View slots
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
