import { io } from "socket.io-client";

const socket = io(import.meta.env.VITE_API_BASE_SOCKET_URL, {
  path: "/socket.io/",
  transports: ["websocket"],
  reconnection: true,
  autoConnect: true,
  query: {
    access_token: import.meta.env.VITE_SOCKET_SECRET_KEY,
  },
});

socket.on("connect", () => {
  console.log("Connected to socket server berhasil");
});
socket.on("disconnect", () => {
  console.log("Disconnected from socket server");
});

socket.on("connect_error", (error) => {
  console.error("Socket connection error:", error);
});

export default socket;
