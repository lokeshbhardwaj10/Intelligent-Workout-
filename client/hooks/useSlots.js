import { useEffect, useState } from 'react';
import api from '../lib/api';
import { useSocket } from '../context/SocketContext';

export function useSlots(centerId, date) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { socket, joinCenter, leaveCenter } = useSocket();

  const refetch = async () => {
    if (!centerId || !date) return;
    setLoading(true);
    setError(null);

    try {
      const response = await api.get(`/slots`, { params: { centerId, date } });
      setSlots(response.data.data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetch();
  }, [centerId, date]);

  useEffect(() => {
    if (!centerId || !socket) return;
    joinCenter(centerId);

    const handleSlotUpdated = (updatedSlot) => {
      const slotId = updatedSlot.slotId || updatedSlot._id;
      setSlots((prev) => prev.map((slot) => (slot._id === slotId ? { ...slot, ...updatedSlot } : slot)));
    };

    const handlePriceUpdate = (payload) => {
      setSlots((prev) => prev.map((slot) => (slot._id === payload.slotId ? { ...slot, currentPrice: payload.newPrice, surgeMultiplier: payload.surgeMultiplier } : slot)));
    };

    const handleSlotAvailable = (payload) => {
      setSlots((prev) => prev.map((slot) => (slot._id === payload.slotId ? { ...slot, status: 'available' } : slot)));
    };

    socket.on('slot_updated', handleSlotUpdated);
    socket.on('price_update', handlePriceUpdate);
    socket.on('slot_available', handleSlotAvailable);

    return () => {
      leaveCenter(centerId);
      socket.off('slot_updated', handleSlotUpdated);
      socket.off('price_update', handlePriceUpdate);
      socket.off('slot_available', handleSlotAvailable);
    };
  }, [centerId, socket]);

  return { slots, loading, error, refetch };
}
