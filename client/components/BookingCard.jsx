'use client';

import { useMemo, useState } from 'react';
import { XCircle } from 'lucide-react';

const statusStyles = {
  confirmed: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
  expired: 'bg-slate-100 text-slate-800',
  completed: 'bg-sky-100 text-sky-800',
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(date);
};

export default function BookingCard({ booking, onCancel }) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const slot = booking.slotId || booking.slot;
  const slotDate = slot?.date ? formatDate(slot.date) : 'Unknown date';
  const slotTime = slot ? `${slot.startTime} - ${slot.endTime}` : 'Unknown time';

  const canCancel = useMemo(() => {
    if (booking.status !== 'confirmed') return false;
    if (!slot?.date || !slot?.startTime) return false;
    const startDate = new Date(`${slot.date.split('T')[0]}T${slot.startTime}:00Z`);
    return startDate.getTime() - Date.now() > 2 * 60 * 60 * 1000;
  }, [booking.status, slot]);

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-base font-semibold text-slate-900">{slot?.centerId?.name || booking.centerId?.name || 'Center'}</p>
          <p className="text-sm text-slate-500">{slotTime}</p>
          <p className="mt-1 text-sm text-slate-500">{slotDate}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${statusStyles[booking.status] || 'bg-slate-100 text-slate-800'}`}>
          {booking.status}
        </span>
      </div>

      <div className="mb-4 flex items-center justify-between rounded-2xl bg-slate-50 p-4">
        <div>
          <p className="text-sm text-slate-500">Price paid</p>
          <p className="text-xl font-semibold">₹{booking.pricePaid}</p>
        </div>
        {canCancel && (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
          >
            <XCircle className="h-4 w-4" /> Cancel
          </button>
        )}
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Confirm cancellation</h3>
            <p className="mt-2 text-sm text-slate-600">Are you sure you want to cancel this booking? This action cannot be undone.</p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Keep booking
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onCancel(booking._id);
                  setConfirmOpen(false);
                }}
                className="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
              >
                Yes, cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
