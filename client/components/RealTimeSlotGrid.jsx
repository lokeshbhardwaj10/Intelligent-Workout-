'use client';

import { useEffect } from 'react';
import { CalendarDays } from 'lucide-react';
import SlotCard from './SlotCard';
import Spinner from './ui/Spinner';
import { useSlots } from '../hooks/useSlots';
import { useSocket } from '../context/SocketContext';

export default function RealTimeSlotGrid({ centerId, selectedDate, onBook, currentUser }) {
  const { slots, loading, error, refetch } = useSlots(centerId, selectedDate);
  const { joinCenter, leaveCenter } = useSocket();

  useEffect(() => {
    if (!centerId) return undefined;
    joinCenter(centerId);
    return () => leaveCenter(centerId);
  }, [centerId, joinCenter, leaveCenter]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-3xl bg-slate-950 px-5 py-4 text-white shadow-lg">
        <div className="flex items-center gap-2 text-sm">
          <CalendarDays className="h-4 w-4" />
          <span>Showing slots for {selectedDate}</span>
        </div>
        <button
          type="button"
          onClick={refetch}
          className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-white/20"
        >
          Refresh
        </button>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-24">
          <Spinner />
        </div>
      )}

      {error && (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error.message || 'Unable to load slots'}</div>
      )}

      {!loading && slots?.length === 0 && (
        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-8 text-center text-slate-600">
          No slots available for this date
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {slots?.map((slot) => (
          <SlotCard key={slot._id} slot={slot} onBook={onBook} currentUser={currentUser} />
        ))}
      </div>
    </div>
  );
}
