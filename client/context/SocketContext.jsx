'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const client = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000', {
      auth: { token },
    });

    setSocket(client);

    client.on('connect', () => {
      setIsConnected(true);
      console.log('Socket connected');
    });

    client.on('disconnect', () => {
      setIsConnected(false);
      console.log('Socket disconnected');
    });

    return () => {
      client.disconnect();
    };
  }, []);

  const joinCenter = (centerId) => {
    socket?.emit('join_center', { centerId });
  };

  const leaveCenter = (centerId) => {
    socket?.emit('leave_center', { centerId });
  };

  const joinSlot = (slotId) => {
    socket?.emit('join_slot', { slotId });
  };

  const leaveSlot = (slotId) => {
    socket?.emit('leave_slot', { slotId });
  };

  return (
    <SocketContext.Provider value={{ socket, isConnected, joinCenter, leaveCenter, joinSlot, leaveSlot }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

export default SocketContext;
