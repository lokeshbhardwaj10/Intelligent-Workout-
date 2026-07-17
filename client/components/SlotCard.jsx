'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ShieldCheck, TrendingUp } from 'lucide-react';
import SurgePriceBadge from './SurgePriceBadge';

const capacityColor = (ratio) => {
  if (ratio > 0.8) return 'bg-red-500';
  if (ratio > 0.6) return 'bg-orange-500';
  if (ratio > 0.4) return 'bg-yellow-400';
  return 'bg-emerald-500';
};

export default function SlotCard({ slot, onBook, currentUser }) {
  const [flash, setFlash] = useState(false);
  const [prevPrice, setPrevPrice] = useState(slot.currentPrice);

  useEffect(() => {
    if (slot.currentPrice !== prevPrice) {
      setFlash(true);
      setPrevPrice(slot.currentPrice);
      const timeout = setTimeout(() => setFlash(false), 500);
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [slot.currentPrice, prevPrice]);

  const typeBadge = useMemo(() => {
    if (slot.type === 'premium') {
      return 'bg-amber-500 text-amber-950';
    }
    return 'bg-slate-200 text-slate-900';
  }, [slot.type]);

  const ratio = slot.capacity ? slot.bookedCount / slot.capacity : 0;
  const progressWidth = `${Math.min(100, Math.round(ratio * 100))}%`;
  const isPremiumLocked = slot.type === 'premium' && currentUser?.type === 'normal';
  const isDisabled = slot.status === 'full' || isPremiumLocked;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      {slot.status === 'full' && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50 text-xl font-bold uppercase tracking-widest text-white">
          FULL
        </div>
      )}
      <div className={`space-y-4 ${slot.status === 'full' ? 'opacity-40' : ''}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-2xl font-semibold leading-tight">{slot.startTime} <span className="text-base font-normal">- {slot.endTime}</span></p>
            <p className="mt-2 text-sm text-slate-500">{slot.capacity - slot.bookedCount} spots left</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${typeBadge}`}> {slot.type === 'premium' ? 'PREMIUM' : 'STANDARD'} </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Capacity</span>
            <span>{slot.bookedCount}/{slot.capacity}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full ${capacityColor(ratio)} transition-all duration-500`} style={{ width: progressWidth }} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">Price</p>
            <p className={`text-3xl font-bold transition ${flash ? 'text-emerald-600' : 'text-slate-900'}`}>₹{slot.currentPrice}</p>
          </div>
          {slot.surgeMultiplier > 1.0 && <SurgePriceBadge multiplier={slot.surgeMultiplier} />}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <ShieldCheck className="h-4 w-4" />
            {slot.type === 'premium' ? 'VIP only' : 'Open to all'}
          </div>
          <button
            type="button"
            onClick={() => onBook(slot)}
            disabled={isDisabled}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${isDisabled ? 'cursor-not-allowed bg-slate-200 text-slate-500' : 'bg-slate-900 text-white hover:bg-slate-700'}`}
            title={isPremiumLocked ? 'VIP membership required' : ''}
          >
            Book <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
