import type { Server } from "socket.io";

let io: Server | null = null;
export function setIo(s: Server): void {
  io = s;
}

/** Push-based updates (ERSS 2.0 recommends push, not poll). */
export function emit(event: string, payload: unknown, room?: string): void {
  if (!io) return;
  if (room) io.to(room).emit(event, payload);
  else io.emit(event, payload);
}
