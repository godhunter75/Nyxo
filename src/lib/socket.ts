import { io } from "socket.io-client";

// In development, the socket connects to the same host/port serving the app.
// Since it's a unified express server, we can rely on the default behavior.
export const socket = io({
  autoConnect: false, // We'll connect manually when the user enters the chat
});
