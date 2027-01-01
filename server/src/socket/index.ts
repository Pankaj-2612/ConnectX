
import { Server } from "socket.io";
import { Server as HTTPServer } from "http";
import { randomUUID } from "crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import Conversation from "../models/Conversation";
import User from "../models/User";
import Call from "../models/Call";

let io: Server;

// Track multiple connections for the same user.
const activeSockets = new Map<string, Set<string>>();

interface ConversationEvent {
  conversationId?: string;
}

interface CallInitiateEvent {
  conversationId: string;
  receiverId: string;
  callType: "audio" | "video";
  offer: unknown;
}

interface CallActionEvent {
  callId: string;
  answer?: unknown;
  localDescription?: unknown;
  candidate?: unknown;
}

interface ActiveCall {
  callId: string;
  recordId: string;
  conversationId: string;
  callerId: string;
  receiverId: string;
  callType: "audio" | "video";
  answeredAt?: Date;
  timeout?: ReturnType<typeof setTimeout>;
}

// Calls automatically expire if not answered within 30 seconds.
const CALL_RING_TIMEOUT = 30_000;

// Active calls are kept in memory while the server is running.
const activeCalls = new Map<string, ActiveCall>();

const getOtherCallParticipant = (
  call: ActiveCall,
  userId: string
): string | null => {
  if (userId === call.callerId) return call.receiverId;
  if (userId === call.receiverId) return call.callerId;
  return null;
};

// Clear the ringing timeout.
const clearCallTimeout = (call: ActiveCall) => {
  if (call.timeout) {
    clearTimeout(call.timeout);
    call.timeout = undefined;
  }
};

// Update a saved call when it finishes.
const finishCallRecord = async (
  call: ActiveCall,
  status: "rejected" | "missed" | "ended" | "failed",
  endReason: string
) => {
  clearCallTimeout(call);

  const endedAt = new Date();

  const duration = call.answeredAt
    ? Math.max(
        0,
        Math.floor(
          (endedAt.getTime() - call.answeredAt.getTime()) / 1000
        )
      )
    : 0;

  await Call.findByIdAndUpdate(call.recordId, {
    $set: {
      status,
      endedAt,
      duration,
      endReason,
    },
  });
};

// Automatically end an unanswered call after 30 seconds.
const handleCallTimeout = async (callId: string) => {
  const call = activeCalls.get(callId);

  // The call may already have been answered or ended.
  if (!call || call.answeredAt) {
    return;
  }

  try {
    await finishCallRecord(
      call,
      "missed",
      "no_answer"
    );

    // Notify both participants that the call timed out.
    io.to(`user:${call.callerId}`).emit("call:ended", {
      callId,
      endedBy: null,
      reason: "timeout",
      status: "missed",
    });

    io.to(`user:${call.receiverId}`).emit("call:ended", {
      callId,
      endedBy: null,
      reason: "timeout",
      status: "missed",
    });

    activeCalls.delete(callId);

    console.log("Call automatically marked as missed:", callId);
  } catch (error) {
    console.error("Call timeout update error:", error);
  }
};

export const initializeSocket = (httpServer: HTTPServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:3000",
      methods: ["GET", "POST", "PATCH", "DELETE"],
      credentials: true,
    },
  });

  // Authenticate socket connection.
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error("Authentication token missing"));
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET as string
      ) as { userId: string };

      socket.data.userId = decoded.userId;

      next();
    } catch {
      next(new Error("Invalid authentication token"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.data.userId as string;

    console.log("Socket connected:", userId);

    // Every connection joins its private user room.
    await socket.join(`user:${userId}`);

    // Track active sockets.
    let sockets = activeSockets.get(userId);

    const isFirstConnection = !sockets || sockets.size === 0;

    if (!sockets) {
      sockets = new Set<string>();
      activeSockets.set(userId, sockets);
    }

    sockets.add(socket.id);

    if (isFirstConnection) {
      await User.findByIdAndUpdate(userId, {
        isOnline: true,
      });

      io.emit("userStatusChanged", {
        userId,
        isOnline: true,
        lastSeen: null,
      });
    }

    // Join conversation room.
    socket.on(
      "joinConversation",
      async (data: string | ConversationEvent) => {
        try {
          const conversationId =
            typeof data === "string" ? data : data?.conversationId;

          if (
            !conversationId ||
            !mongoose.Types.ObjectId.isValid(conversationId)
          ) {
            console.log("Invalid conversation ID received:", data);
            return;
          }

          const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: userId,
          });

          if (!conversation) {
            console.log(
              "User is not a participant in conversation:",
              conversationId
            );
            return;
          }

          await socket.join(conversationId);

          console.log(
            `User ${userId} joined conversation room ${conversationId}`
          );

          socket.emit("conversationJoined", {
            conversationId,
            success: true,
          });
        } catch (error) {
          console.error("Join conversation error:", error);
        }
      }
    );

    // Leave conversation room.
    socket.on(
      "leaveConversation",
      (data: string | ConversationEvent) => {
        const conversationId =
          typeof data === "string" ? data : data?.conversationId;

        if (
          !conversationId ||
          !mongoose.Types.ObjectId.isValid(conversationId)
        ) {
          return;
        }

        socket.leave(conversationId);

        console.log(
          `User ${userId} left conversation room ${conversationId}`
        );
      }
    );

    // Typing indicator.
    socket.on("typing", (data: ConversationEvent) => {
      const conversationId = data?.conversationId;

      if (
        !conversationId ||
        !mongoose.Types.ObjectId.isValid(conversationId) ||
        !socket.rooms.has(conversationId)
      ) {
        return;
      }

      socket.to(conversationId).emit("userTyping", {
        conversationId,
        userId,
        isTyping: true,
      });
    });

    // Stop typing indicator.
    socket.on("stopTyping", (data: ConversationEvent) => {
      const conversationId = data?.conversationId;

      if (
        !conversationId ||
        !mongoose.Types.ObjectId.isValid(conversationId) ||
        !socket.rooms.has(conversationId)
      ) {
        return;
      }

      socket.to(conversationId).emit("userTyping", {
        conversationId,
        userId,
        isTyping: false,
      });
    });

    // Start an audio or video call.
    socket.on(
      "call:initiate",
      async (data: CallInitiateEvent) => {
        try {
          const {
            conversationId,
            receiverId,
            callType,
            offer,
          } = data || {};

          if (
            !conversationId ||
            !receiverId ||
            !mongoose.Types.ObjectId.isValid(conversationId) ||
            !mongoose.Types.ObjectId.isValid(receiverId) ||
            receiverId === userId ||
            !offer ||
            (callType !== "audio" && callType !== "video")
          ) {
            socket.emit("call:error", {
              message: "Invalid call information.",
            });
            return;
          }

          const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: {
              $all: [userId, receiverId],
            },
          });

          if (!conversation) {
            socket.emit("call:error", {
              message: "You cannot call this user.",
            });
            return;
          }

          const userAlreadyInCall = Array.from(
            activeCalls.values()
          ).some(
            (call) =>
              call.callerId === userId ||
              call.receiverId === userId ||
              call.callerId === receiverId ||
              call.receiverId === receiverId
          );

          if (userAlreadyInCall) {
            socket.emit("call:error", {
              message: "One of the users is already in a call.",
            });
            return;
          }

          const callId = randomUUID();

          // Save the call in MongoDB before notifying the receiver.
          const savedCall = await Call.create({
            conversation: conversationId,
            caller: userId,
            receiver: receiverId,
            callType,
            status: "ringing",
            startedAt: new Date(),
            duration: 0,
          });

          const call: ActiveCall = {
            callId,
            recordId: savedCall._id.toString(),
            conversationId,
            callerId: userId,
            receiverId,
            callType,
          };

          activeCalls.set(callId, call);

          // Start the 30-second ringing timeout.
          call.timeout = setTimeout(() => {
            void handleCallTimeout(callId);
          }, CALL_RING_TIMEOUT);

          io.to(`user:${receiverId}`).emit("call:incoming", {
            callId,
            conversationId,
            callerId: userId,
            callType,
            offer,
          });

          socket.emit("call:initiated", {
            callId,
            receiverId,
            callType,
          });

          console.log(
            `${callType} call initiated: ${userId} -> ${receiverId}`
          );
        } catch (error) {
          console.error("Call initiation error:", error);

          socket.emit("call:error", {
            message: "Unable to start the call.",
          });
        }
      }
    );

    // Accept an incoming call and send the WebRTC answer.
    socket.on(
      "call:accept",
      async (data: CallActionEvent) => {
        try {
          const { callId } = data || {};

          // Support both frontend payload property names.
          const answer = data?.answer ?? data?.localDescription;

          const call = activeCalls.get(callId);

          if (
            !call ||
            call.receiverId !== userId ||
            !answer ||
            call.answeredAt
          ) {
            socket.emit("call:error", {
              message: "This call cannot be accepted.",
            });
            return;
          }

          // Mark it answered immediately to prevent timeout races.
          const answeredAt = new Date();

          call.answeredAt = answeredAt;
          clearCallTimeout(call);

          await Call.findByIdAndUpdate(call.recordId, {
            $set: {
              status: "answered",
              answeredAt,
            },
          });

          io.to(`user:${call.callerId}`).emit("call:accepted", {
            callId,
            answer,
            receiverId: userId,
          });

          socket.emit("call:connected", {
            callId,
            callerId: call.callerId,
          });

          console.log("Call accepted:", callId);
        } catch (error) {
          console.error("Call acceptance error:", error);

          socket.emit("call:error", {
            message: "Unable to accept this call.",
          });
        }
      }
    );

    // Reject an incoming call.
    socket.on(
      "call:reject",
      async (data: CallActionEvent) => {
        try {
          const { callId } = data || {};
          const call = activeCalls.get(callId);

          if (!call || call.receiverId !== userId) {
            return;
          }

          await finishCallRecord(
            call,
            "rejected",
            "rejected"
          );

          io.to(`user:${call.callerId}`).emit("call:rejected", {
            callId,
            rejectedBy: userId,
          });

          activeCalls.delete(callId);

          console.log("Call rejected:", callId);
        } catch (error) {
          console.error("Call rejection error:", error);

          socket.emit("call:error", {
            message: "Unable to reject this call.",
          });
        }
      }
    );

    // Relay ICE candidates between the two call participants.
    socket.on(
      "call:ice-candidate",
      (data: CallActionEvent) => {
        const { callId, candidate } = data || {};
        const call = activeCalls.get(callId);

        if (!call || !candidate) return;

        const receiverId = getOtherCallParticipant(call, userId);

        if (!receiverId) return;

        io.to(`user:${receiverId}`).emit("call:ice-candidate", {
          callId,
          candidate,
          senderId: userId,
        });
      }
    );

    // End an active call.
    socket.on(
      "call:end",
      async (data: CallActionEvent) => {
        try {
          const { callId } = data || {};
          const call = activeCalls.get(callId);

          if (!call) return;

          const receiverId = getOtherCallParticipant(call, userId);

          if (!receiverId) return;

          const status = call.answeredAt ? "ended" : "missed";

          await finishCallRecord(
            call,
            status,
            call.answeredAt ? "ended" : "cancelled"
          );

          io.to(`user:${receiverId}`).emit("call:ended", {
            callId,
            endedBy: userId,
            status,
          });

          socket.emit("call:ended", {
            callId,
            endedBy: userId,
            status,
          });

          activeCalls.delete(callId);

          console.log("Call ended:", callId);
        } catch (error) {
          console.error("Call ending error:", error);

          socket.emit("call:error", {
            message: "Unable to end the call.",
          });
        }
      }
    );

    // Clear typing status before socket rooms are removed.
    socket.on("disconnecting", () => {
      for (const room of socket.rooms) {
        if (room === socket.id || room.startsWith("user:")) continue;

        socket.to(room).emit("userTyping", {
          conversationId: room,
          userId,
          isTyping: false,
        });
      }
    });

    // Disconnect handling.
    socket.on("disconnect", async () => {
      console.log("Socket disconnected:", userId);

      // End calls involving this user.
      for (const [callId, call] of activeCalls.entries()) {
        const otherUserId = getOtherCallParticipant(call, userId);

        if (!otherUserId) continue;

        try {
          const status = call.answeredAt ? "ended" : "missed";

          await finishCallRecord(
            call,
            status,
            "disconnected"
          );

          io.to(`user:${otherUserId}`).emit("call:ended", {
            callId,
            endedBy: userId,
            reason: "disconnected",
            status,
          });

          activeCalls.delete(callId);
        } catch (error) {
          console.error(
            "Call disconnect update error:",
            error
          );
        }
      }

      const userSockets = activeSockets.get(userId);

      if (!userSockets) return;

      userSockets.delete(socket.id);

      // Another tab or device is still connected.
      if (userSockets.size > 0) return;

      activeSockets.delete(userId);

      const lastSeen = new Date();

      await User.findByIdAndUpdate(userId, {
        isOnline: false,
        lastSeen,
      });

      io.emit("userStatusChanged", {
        userId,
        isOnline: false,
        lastSeen,
      });
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized");
  }

  return io;
};
