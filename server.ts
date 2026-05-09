import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import path from 'path';

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

  // Socket.io setup
  const io = new Server(httpServer, {
    cors: { origin: '*' }
  });

  // Simple in-memory queue and room management for matching
  const waitingUsers = new Set<string>(); // Set of socket IDs
  const activeRooms = new Map<string, string>(); // socketId -> roomId
  let currentUsersOnline = 142000 + Math.floor(Math.random() * 1000); // Simulated baseline

  setInterval(() => {
    // Simulate minor fluctuations in online user count
    currentUsersOnline += Math.floor(Math.random() * 11) - 5;
    io.emit('online_count', currentUsersOnline);
  }, 5000);

  io.on('connection', (socket) => {
    currentUsersOnline++;
    io.emit('online_count', currentUsersOnline);

    const disconnectFromRoom = () => {
      const roomId = activeRooms.get(socket.id);
      if (roomId) {
        socket.to(roomId).emit('stranger_disconnected');
        socket.leave(roomId);
        activeRooms.delete(socket.id);
      }
      waitingUsers.delete(socket.id);
    };

    socket.on('find_stranger', () => {
      disconnectFromRoom();
      
      if (waitingUsers.size > 0) {
        // Match found!
        const partnerId = waitingUsers.values().next().value;
        waitingUsers.delete(partnerId);

        const roomId = `room_${socket.id}_${partnerId}`;
        
        // Join both to room
        socket.join(roomId);
        const partnerSocket = io.sockets.sockets.get(partnerId);
        if (partnerSocket) {
          partnerSocket.join(roomId);
          
          activeRooms.set(socket.id, roomId);
          activeRooms.set(partnerId, roomId);

          io.to(roomId).emit('chat_start');
        } else {
          // Partner disconnected gracefully while waiting, requeue this user
          waitingUsers.add(socket.id);
        }
      } else {
        // No one waiting, join queue
        waitingUsers.add(socket.id);
      }
    });

    socket.on('skip', () => {
      const roomId = activeRooms.get(socket.id);
      if (roomId) {
        socket.to(roomId).emit('stranger_disconnected');
        
        // Remove partner from room mapping so they know they are disconnected
        // (Iterate to find partner)
        for (const [sId, rId] of activeRooms.entries()) {
          if (rId === roomId && sId !== socket.id) {
            activeRooms.delete(sId);
            const pSocket = io.sockets.sockets.get(sId);
            pSocket?.leave(roomId);
          }
        }
        
        socket.leave(roomId);
        activeRooms.delete(socket.id);
      } else {
        waitingUsers.delete(socket.id);
      }
      
      // Auto-requeue the user who skipped
      socket.emit('skipped');
    });

    socket.on('send_message', (msgObj) => {
      const roomId = activeRooms.get(socket.id);
      if (roomId) {
        // Broadcast to others in the room
        socket.to(roomId).emit('receive_message', msgObj);
      }
    });

    socket.on('message_read', () => {
      const roomId = activeRooms.get(socket.id);
      if (roomId) socket.to(roomId).emit('message_read');
    });

    socket.on('message_react', (data) => {
      const roomId = activeRooms.get(socket.id);
      if (roomId) socket.to(roomId).emit('message_react', data);
    });

    socket.on('typing', (isTyping) => {
      const roomId = activeRooms.get(socket.id);
      if (roomId) {
        socket.to(roomId).emit('stranger_typing', isTyping);
      }
    });

    socket.on('disconnect', () => {
      disconnectFromRoom();
      currentUsersOnline--;
      io.emit('online_count', currentUsersOnline);
    });
  });

  // API Route
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', activeUsers: currentUsersOnline });
  });

  // Vite Integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Nyxo server running on http://localhost:${PORT}`);
  });
}

startServer();
