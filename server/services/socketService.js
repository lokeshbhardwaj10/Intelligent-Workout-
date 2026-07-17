const { Server } = require('socket.io');

let ioInstance = null;

exports.initSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || '*',
      methods: ['GET', 'POST'],
    },
  });

  ioInstance = io;

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join_center', ({ centerId }) => {
      socket.join(`center:${centerId}`);
      console.log(`User joined center room: ${centerId}`);
    });

    socket.on('join_slot', ({ slotId }) => {
      socket.join(`slot:${slotId}`);
      console.log(`User watching slot: ${slotId}`);
    });

    socket.on('leave_center', ({ centerId }) => {
      socket.leave(`center:${centerId}`);
    });

    socket.on('leave_slot', ({ slotId }) => {
      socket.leave(`slot:${slotId}`);
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
    });
  });

  return io;
};

exports.getIO = () => {
  if (!ioInstance) {
    throw new Error('Socket.IO has not been initialized');
  }
  return ioInstance;
};
