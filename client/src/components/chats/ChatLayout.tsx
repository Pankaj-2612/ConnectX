"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import Sidebar from "./Sidebar";
import ChatHeader from "./ChatHeader";
import MessageList, { type CallEntry } from "./MessageList";
import MessageInput from "./MessageInput";

import API from "@/services/api";
import socket from "@/services/socket";
import { useAuth } from "@/context/AuthContext";

interface User {
  _id: string;
  username: string;
  email?: string;
  avatar?: string;
  isOnline?: boolean;
  lastSeen?: string | null;
}

interface BackendMessage {
  _id: string;
  conversationId: string | { _id: string };
  sender: User | string;
  content: string;
  messageType?: "text" | "image" | "video" | "file";
  isRead?: boolean;
  readBy?: (User | string)[];
  isEdited?: boolean;
  isDeletedForEveryone?: boolean;
  createdAt: string;
  updatedAt?: string;
}

interface BackendConversation {
  _id: string;
  participants: User[];
  lastMessage?: BackendMessage;
  updatedAt?: string;
}

interface BackendCall {
  _id: string;
  conversation: string | { _id: string };
  caller: User | string;
  receiver: User | string;
  callType: "audio" | "video";
  status:
    | "ringing"
    | "answered"
    | "rejected"
    | "missed"
    | "ended"
    | "failed";
  startedAt: string;
  answeredAt?: string;
  endedAt?: string;
  duration?: number;
  endReason?: string;
}

interface Message {
  id: string;
  text: string;
  sender: "me" | "other";
  time: string;
  createdAt?: string;
  messageType?: "text" | "image" | "video" | "file";
  isSeen?: boolean;
  isEdited?: boolean;
  isDeletedForEveryone?: boolean;
}

interface Conversation {
  id: string;
  participantId: string;
  name: string;
  email?: string;
  avatar: string;
  status: "online" | "offline";
  lastSeen: string | null;
  lastMessage: string;
  lastActivityAt?: string | Date;
  messages: Message[];
  calls: CallEntry[];
}

interface MessagesReadEvent {
  conversationId: string;
  userId?: string;
  readerId?: string;
  readBy?: string;
  messageIds?: string[];
}

interface UserStatusChangedEvent {
  userId: string;
  isOnline: boolean;
  lastSeen?: string;
}

interface UserTypingEvent {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

interface MessageEditedEvent {
  messageId: string;
  conversationId: string;
  content: string;
}

interface MessageDeletedEvent {
  messageId: string;
  conversationId: string;
  content: string;
  isDeletedForEveryone: boolean;
}

type CallType = "audio" | "video";

type CallPhase =
  | "idle"
  | "calling"
  | "ringing"
  | "connecting"
  | "connected";

interface CallInfo {
  callId: string;
  callType: CallType;
  peerName: string;
  peerAvatar: string;
  direction: "outgoing" | "incoming";
}

interface IncomingCallEvent {
  callId: string;
  conversationId: string;
  callerId: string;
  callType: CallType;
  offer: RTCSessionDescriptionInit;
}

interface CallAcceptedEvent {
  callId: string;
  answer: RTCSessionDescriptionInit;
  receiverId: string;
}

interface CallIceEvent {
  callId: string;
  candidate: RTCIceCandidateInit;
  senderId: string;
}

interface CallEndedEvent {
  callId: string;
  endedBy: string | null;
  reason?: string;
  status?: string;
}

function getId(
  value: string | { _id: string } | undefined | null
): string {
  if (!value) return "";
  return typeof value === "string" ? value : value._id;
}

function getConversationPreview(message?: BackendMessage): string {
  if (!message) return "";

  if (message.isDeletedForEveryone) {
    return "This message was deleted";
  }

  switch (message.messageType || "text") {
    case "image":
      return "Photo";
    case "video":
      return "Video";
    case "file":
      return "File";
    default:
      return message.content;
  }
}

function getCallPreview(call: CallEntry): string {
  const callName =
    call.callType === "video" ? "video call" : "voice call";

  const reason = (call.endReason || "").toLowerCase();

  if (
    reason.includes("busy") ||
    reason.includes("already_in_call") ||
    reason.includes("already in call")
  ) {
    return `Busy · ${callName}`;
  }

  if (call.status === "missed") {
    return `Missed ${callName}`;
  }

  if (call.status === "rejected") {
    return `Declined ${callName}`;
  }

  if (call.status === "failed") {
    return `Failed ${callName}`;
  }

  return call.direction === "outgoing"
    ? `Outgoing ${callName}`
    : `Incoming ${callName}`;
}

function extractMessages(response: any): BackendMessage[] {
  const body = response?.data;

  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.messages)) return body.messages;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.data?.messages)) return body.data.messages;

  return [];
}

function extractConversations(response: any): BackendConversation[] {
  const body = response?.data;

  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.conversations)) return body.conversations;
  if (Array.isArray(body?.data)) return body.data;

  if (Array.isArray(body?.data?.conversations)) {
    return body.data.conversations;
  }

  return [];
}

function extractCalls(response: any): BackendCall[] {
  const body = response?.data;

  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.calls)) return body.calls;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.data?.calls)) return body.data.calls;

  return [];
}

function extractSocketMessage(payload: any): BackendMessage | null {
  if (!payload) return null;

  const candidate =
    payload.message ||
    payload.data?.message ||
    payload.data ||
    payload;

  if (
    candidate?._id &&
    candidate?.sender &&
    candidate?.content !== undefined
  ) {
    return {
      ...candidate,
      conversationId:
        candidate.conversationId ||
        payload.conversationId ||
        payload.data?.conversationId,
    } as BackendMessage;
  }

  return null;
}

export default function ChatLayout() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [showUsers, setShowUsers] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  const [pageLoading, setPageLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(false);
  const [error, setError] = useState("");
  const [typingUserId, setTypingUserId] = useState<string | null>(null);

  const [callPhase, setCallPhase] = useState<CallPhase>("idle");
  const [callInfo, setCallInfo] = useState<CallInfo | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  const selectedIdRef = useRef<string | null>(null);
  const currentUserId = user?._id || "";

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const callIdRef = useRef<string | null>(null);
  const activeCallConversationIdRef = useRef<string | null>(null);
  const incomingOfferRef = useRef<RTCSessionDescriptionInit | null>(null);
  const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const pendingLocalCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  const acceptingCallRef = useRef(false);
  const acceptedAnswerCallIdRef = useRef<string | null>(null);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  const selectedConversation =
    conversations.find((item) => item.id === selectedId) || null;

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }

    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;

      remoteVideoRef.current.play().catch((err) => {
        console.warn("Remote video playback was blocked:", err);
      });
    }

    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;

      remoteAudioRef.current.play().catch((err) => {
        console.warn("Remote audio playback was blocked:", err);
      });
    }
  }, [remoteStream, callPhase, callInfo]);

  const formatMessage = useCallback(
    (message: BackendMessage): Message => {
      const senderId =
        typeof message.sender === "string"
          ? message.sender
          : message.sender?._id;

      const readByIds = (message.readBy || []).map((item) =>
        typeof item === "string" ? item : item._id
      );

      const isMine = senderId === currentUserId;

      return {
        id: message._id,
        text: message.content,
        sender: isMine ? "me" : "other",
        messageType: message.messageType || "text",
        time: message.createdAt
          ? new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "",
        createdAt: message.createdAt,
        isSeen: isMine
          ? readByIds.some((id) => id !== currentUserId)
          : false,
        isEdited: message.isEdited || false,
        isDeletedForEveryone: message.isDeletedForEveryone || false,
      };
    },
    [currentUserId]
  );

  const formatCall = useCallback(
    (call: BackendCall): CallEntry | null => {
      if (!call?._id || !call.startedAt) return null;

      const callerId = getId(call.caller);

      return {
        id: call._id,
        callType: call.callType,
        status: call.status,
        direction: callerId === currentUserId ? "outgoing" : "incoming",
        startedAt: call.startedAt,
        duration: call.duration || 0,
        endReason: call.endReason || "",
      };
    },
    [currentUserId]
  );

  const formatConversation = useCallback(
    (conversation: BackendConversation): Conversation | null => {
      const otherUser = conversation.participants?.find(
        (participant) => participant._id !== currentUserId
      );

      if (!otherUser) return null;

      return {
        id: conversation._id,
        participantId: otherUser._id,
        name: otherUser.username,
        email: otherUser.email || "",
        avatar: otherUser.avatar || "",
        status: otherUser.isOnline ? "online" : "offline",
        lastSeen: otherUser.lastSeen || null,
        lastMessage: getConversationPreview(conversation.lastMessage),
        lastActivityAt:
          conversation.lastMessage?.createdAt || conversation.updatedAt,
        messages: [],
        calls: [],
      };
    },
    [currentUserId]
  );

  const fetchCallHistory = useCallback(
    async (conversationId: string) => {
      if (!conversationId) return;

      try {
        const response = await API.get(
          `/calls?conversationId=${encodeURIComponent(conversationId)}`
        );

        const backendCalls = extractCalls(response);

        const formattedCalls = backendCalls
          .map(formatCall)
          .filter((item): item is CallEntry => item !== null)
          .sort(
            (a, b) =>
              new Date(a.startedAt).getTime() -
              new Date(b.startedAt).getTime()
          );

        setConversations((previous) =>
          previous.map((conversation) => {
            if (conversation.id !== conversationId) return conversation;

            const latestCall = formattedCalls[formattedCalls.length - 1];

            const latestMessage = conversation.messages.reduce<Message | null>(
              (latest, message) => {
                if (!message.createdAt) return latest;

                if (
                  !latest ||
                  new Date(message.createdAt).getTime() >
                    new Date(latest.createdAt || 0).getTime()
                ) {
                  return message;
                }

                return latest;
              },
              null
            );

            const callIsLatest =
              latestCall &&
              (!latestMessage?.createdAt ||
                new Date(latestCall.startedAt).getTime() >
                  new Date(latestMessage.createdAt).getTime());

            return {
              ...conversation,
              calls: formattedCalls,
              lastMessage: callIsLatest
                ? getCallPreview(latestCall)
                : conversation.lastMessage,
              lastActivityAt: callIsLatest
                ? latestCall.startedAt
                : conversation.lastActivityAt,
            };
          })
        );
      } catch (err: any) {
        console.error(
          "Fetch call history error:",
          err?.response?.data || err
        );
      }
    },
    [formatCall]
  );

  const fetchConversations = useCallback(async () => {
    try {
      const response = await API.get("/chats");
      const backendConversations = extractConversations(response);

      let backendCalls: BackendCall[] = [];

      try {
        const callsResponse = await API.get("/calls");
        backendCalls = extractCalls(callsResponse);
      } catch (callError) {
        console.error("Unable to load sidebar call history:", callError);
      }

      setConversations((previous) =>
        backendConversations.flatMap((item): Conversation[] => {
          const formatted = formatConversation(item);

          if (!formatted) return [];

          const existing = previous.find(
            (conversation) => conversation.id === formatted.id
          );

          const conversationCalls = backendCalls
            .filter((call) => getId(call.conversation) === formatted.id)
            .map(formatCall)
            .filter((call): call is CallEntry => call !== null)
            .sort(
              (a, b) =>
                new Date(a.startedAt).getTime() -
                new Date(b.startedAt).getTime()
            );

          const latestCall =
            conversationCalls[conversationCalls.length - 1];

          const latestBackendMessage = item.lastMessage;

          const callIsLatest =
            latestCall &&
            (!latestBackendMessage?.createdAt ||
              new Date(latestCall.startedAt).getTime() >
                new Date(latestBackendMessage.createdAt).getTime());

          return [
            {
              ...formatted,
              messages: existing?.messages || [],
              calls: conversationCalls,
              lastMessage: callIsLatest
                ? getCallPreview(latestCall)
                : formatted.lastMessage,
              lastActivityAt: callIsLatest
                ? latestCall.startedAt
                : formatted.lastActivityAt,
            },
          ];
        })
      );

      setSelectedId((previousId) => {
        if (
          previousId &&
          backendConversations.some((item) => item._id === previousId)
        ) {
          return previousId;
        }

        return backendConversations[0]?._id || null;
      });
    } catch (err) {
      console.error("Fetch conversations error:", err);
      setError("Unable to load conversations.");
    }
  }, [formatConversation, formatCall]);

  const fetchMessages = useCallback(
    async (conversationId: string) => {
      try {
        const response = await API.get(`/messages/${conversationId}`);
        const backendMessages = extractMessages(response);

        const formattedMessages = backendMessages.map(formatMessage);

        setConversations((previous) =>
          previous.map((conversation) =>
            conversation.id === conversationId
              ? {
                  ...conversation,
                  messages: formattedMessages,
                }
              : conversation
          )
        );

        await API.patch(`/messages/${conversationId}/read`);
      } catch (err: any) {
        console.error(
          "Fetch messages error:",
          err?.response?.data || err
        );

        setError(
          err?.response?.data?.message ||
            "Unable to load messages."
        );
      }
    },
    [formatMessage]
  );

  const addMessageToConversation = useCallback(
    (message: BackendMessage) => {
      const conversationId = getId(message.conversationId);

      if (!conversationId || !message._id) return;

      const formatted = formatMessage(message);

      setConversations((previous) =>
        previous.map((conversation) => {
          if (conversation.id !== conversationId) return conversation;

          const exists = conversation.messages.some(
            (item) => item.id === formatted.id
          );

          return {
            ...conversation,
            lastMessage:
              formatted.messageType === "image"
                ? "Photo"
                : formatted.messageType === "video"
                  ? "Video"
                  : formatted.messageType === "file"
                    ? "File"
                    : formatted.text,
            lastActivityAt: formatted.createdAt || new Date().toISOString(),
            messages: exists
              ? conversation.messages
              : [...conversation.messages, formatted],
          };
        })
      );
    },
    [formatMessage]
  );

  const fetchUsers = useCallback(async () => {
    try {
      setUsersLoading(true);

      const response = await API.get("/users");
      const body = response.data;

      const fetchedUsers = Array.isArray(body)
        ? body
        : body?.users || body?.data || [];

      setUsers(
        fetchedUsers.filter((item: User) => item._id !== currentUserId)
      );
    } catch (err) {
      console.error("Fetch users error:", err);
      setError("Unable to load users.");
    } finally {
      setUsersLoading(false);
    }
  }, [currentUserId]);

  const handleSelectChat = (conversationId: string) => {
    setSelectedId(conversationId);
    setShowUsers(false);
    setMobileChatOpen(true);
    setTypingUserId(null);
  };

  const handleDeleteChat = async () => {
    const conversationId = selectedId;

    if (!conversationId) return;

    try {
      setError("");

      await API.delete(`/chats/${conversationId}`);

      setConversations((previous) =>
        previous.filter((conversation) => conversation.id !== conversationId)
      );

      setSelectedId(null);
      setTypingUserId(null);
      setMobileChatOpen(false);
    } catch (err: any) {
      console.error(
        "Delete chat error:",
        err?.response?.data || err
      );

      setError(
        err?.response?.data?.message ||
          "Unable to delete this chat. Please try again."
      );
    }
  };

  const handleNewChat = async (participantId: string) => {
    try {
      setError("");

      const response = await API.post("/chats", { participantId });

      const conversation =
        response.data?.data || response.data?.conversation;

      await fetchConversations();

      if (conversation?._id) {
        handleSelectChat(conversation._id);
      } else {
        const refreshed = await API.get("/chats");
        const list = extractConversations(refreshed);

        const matching = list.find((item) =>
          item.participants?.some(
            (participant) => participant._id === participantId
          )
        );

        if (matching) handleSelectChat(matching._id);
      }

      setShowUsers(false);
    } catch (err) {
      console.error("Create conversation error:", err);
      setError("Unable to start conversation.");
    }
  };

  const handleSendMessage = async (content: string) => {
    if (!selectedId || !content.trim()) return;

    try {
      setError("");

      const conversationId = selectedId;

      const response = await API.post("/messages", {
        conversationId,
        content: content.trim(),
        messageType: "text",
      });

      const savedMessage =
        response.data?.data ||
        response.data?.messageData ||
        response.data?.message;

      if (savedMessage?._id) {
        addMessageToConversation(savedMessage);
      } else {
        await fetchMessages(conversationId);
      }

      socket.emit("stopTyping", { conversationId });

      await fetchConversations();
    } catch (err: any) {
      console.error(
        "Send message error:",
        err?.response?.data || err
      );

      setError(
        err?.response?.data?.message ||
          "Unable to send message."
      );
    }
  };

  const handleEditMessage = async (
    messageId: string,
    content: string
  ) => {
    try {
      const response = await API.patch(`/messages/${messageId}/edit`, {
        content,
      });

      const updated =
        response.data?.data ||
        response.data?.message ||
        response.data?.updatedMessage;

      setConversations((previous) =>
        previous.map((conversation) => ({
          ...conversation,
          messages: conversation.messages.map((message) =>
            message.id === messageId
              ? {
                  ...message,
                  text: updated?.content || content,
                  isEdited: true,
                }
              : message
          ),
        }))
      );
    } catch (err: any) {
      console.error("Edit message error:", err?.response?.data || err);
      setError(err?.response?.data?.message || "Unable to edit message.");
    }
  };

  const handleDeleteMessageForMe = async (messageId: string) => {
    try {
      await API.delete(`/messages/${messageId}/me`);

      setConversations((previous) =>
        previous.map((conversation) => ({
          ...conversation,
          messages: conversation.messages.filter(
            (message) => message.id !== messageId
          ),
        }))
      );
    } catch (err: any) {
      console.error("Delete message error:", err?.response?.data || err);
      setError(err?.response?.data?.message || "Unable to delete message.");
    }
  };

  const handleDeleteMessageForEveryone = async (messageId: string) => {
    try {
      await API.delete(`/messages/${messageId}`);

      setConversations((previous) =>
        previous.map((conversation) => ({
          ...conversation,
          messages: conversation.messages.map((message) =>
            message.id === messageId
              ? {
                  ...message,
                  text: "This message was deleted",
                  isDeletedForEveryone: true,
                  isEdited: false,
                }
              : message
          ),
        }))
      );
    } catch (err: any) {
      console.error("Delete message error:", err?.response?.data || err);
      setError(
        err?.response?.data?.message ||
          "Unable to delete message for everyone."
      );
    }
  };

  const handleTypingStart = () => {
    if (selectedId && socket.connected) {
      socket.emit("typing", { conversationId: selectedId });
    }
  };

  const handleTypingStop = () => {
    if (selectedId && socket.connected) {
      socket.emit("stopTyping", { conversationId: selectedId });
    }
  };

  const cleanupCall = useCallback(() => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.onicecandidate = null;
      peerConnectionRef.current.ontrack = null;
      peerConnectionRef.current.onconnectionstatechange = null;
      peerConnectionRef.current.oniceconnectionstatechange = null;
      peerConnectionRef.current.onsignalingstatechange = null;
      peerConnectionRef.current.onicegatheringstatechange = null;

      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }

    remoteStreamRef.current = null;
    pendingIceCandidatesRef.current = [];
    pendingLocalCandidatesRef.current = [];
    incomingOfferRef.current = null;
    callIdRef.current = null;
    activeCallConversationIdRef.current = null;

    acceptingCallRef.current = false;
    acceptedAnswerCallIdRef.current = null;

    setRemoteStream(null);
    setCallInfo(null);
    setCallPhase("idle");
    setIsMuted(false);
    setIsCameraOff(false);
  }, []);

  const flushPendingIceCandidates = useCallback(async () => {
    const peer = peerConnectionRef.current;

    if (!peer?.remoteDescription) return;

    const candidates = [...pendingIceCandidatesRef.current];
    pendingIceCandidatesRef.current = [];

    for (const candidate of candidates) {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(candidate));
        console.log("QUEUED REMOTE ICE CANDIDATE ADDED");
      } catch (err) {
        console.error("Unable to add queued ICE candidate:", err);
      }
    }
  }, []);

  const flushPendingLocalCandidates = useCallback(() => {
    const callId = callIdRef.current;

    if (!callId) return;

    const candidates = [...pendingLocalCandidatesRef.current];
    pendingLocalCandidatesRef.current = [];

    candidates.forEach((candidate) => {
      console.log("SENDING QUEUED LOCAL ICE CANDIDATE");

      socket.emit("call:ice-candidate", {
        callId,
        candidate,
      });
    });
  }, []);

  const createPeerConnection = useCallback(
    (callId: string, stream: MediaStream) => {
      console.log("CREATING PEER CONNECTION:", callId || "Pending call ID");

      const peer = new RTCPeerConnection({
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" },
        ],
      });

      peerConnectionRef.current = peer;

      remoteStreamRef.current = new MediaStream();
      setRemoteStream(remoteStreamRef.current);

      stream.getTracks().forEach((track) => {
        console.log("LOCAL TRACK:", {
          kind: track.kind,
          enabled: track.enabled,
          readyState: track.readyState,
        });

        peer.addTrack(track, stream);
      });

      peer.ontrack = (event) => {
        console.log("REMOTE TRACK RECEIVED:", {
          kind: event.track.kind,
          readyState: event.track.readyState,
          streams: event.streams.length,
        });

        const incomingStream = event.streams[0];

        if (incomingStream) {
          incomingStream.getTracks().forEach((track) => {
            const existing = remoteStreamRef.current
              ?.getTracks()
              .some((item) => item.id === track.id);

            if (!existing) {
              remoteStreamRef.current?.addTrack(track);
            }
          });
        } else if (
          !remoteStreamRef.current
            ?.getTracks()
            .some((track) => track.id === event.track.id)
        ) {
          remoteStreamRef.current?.addTrack(event.track);
        }

        if (remoteStreamRef.current) {
          console.log(
            "REMOTE STREAM TRACKS:",
            remoteStreamRef.current.getTracks().map((track) => ({
              kind: track.kind,
              readyState: track.readyState,
            }))
          );

          setRemoteStream(remoteStreamRef.current);
        }
      };

      peer.onicecandidate = (event) => {
        if (!event.candidate) {
          console.log("ICE CANDIDATE GATHERING COMPLETED");
          return;
        }

        const candidate = event.candidate.toJSON();

        console.log("LOCAL ICE CANDIDATE:", {
          type: event.candidate.type,
          protocol: event.candidate.protocol,
          address: event.candidate.address,
        });

        if (callIdRef.current) {
          socket.emit("call:ice-candidate", {
            callId: callIdRef.current,
            candidate,
          });
        } else {
          pendingLocalCandidatesRef.current.push(candidate);
        }
      };

      peer.oniceconnectionstatechange = () => {
        console.log("ICE CONNECTION STATE:", peer.iceConnectionState);

        if (peer.iceConnectionState === "failed") {
          console.error("ICE CONNECTION FAILED");
        }

        if (peer.iceConnectionState === "disconnected") {
          console.warn("ICE CONNECTION DISCONNECTED");
        }
      };

      peer.onsignalingstatechange = () => {
        console.log("SIGNALING STATE:", peer.signalingState);
      };

      peer.onicegatheringstatechange = () => {
        console.log("ICE GATHERING STATE:", peer.iceGatheringState);
      };

      peer.onconnectionstatechange = () => {
        console.log("PEER CONNECTION STATE:", peer.connectionState);

        if (peer.connectionState === "connected") {
          console.log("WEBRTC MEDIA CONNECTION ESTABLISHED");
          setCallPhase("connected");
        }

        if (peer.connectionState === "failed") {
          console.error("WEBRTC CONNECTION FAILED");

          setError("The call connection failed. Please try again.");

          const activeCallId = callIdRef.current;

          if (activeCallId) {
            socket.emit("call:end", { callId: activeCallId });
          }

          cleanupCall();
        }
      };

      return peer;
    },
    [cleanupCall]
  );

  const handleStartCall = async (callType: CallType) => {
    if (!selectedConversation || callPhase !== "idle") return;

    if (!socket.connected) {
      setError("Connecting to the call service. Please try again.");
      return;
    }

    try {
      setError("");

      activeCallConversationIdRef.current = selectedConversation.id;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === "video",
      });

      localStreamRef.current = stream;

      setCallInfo({
        callId: "",
        callType,
        peerName: selectedConversation.name,
        peerAvatar: selectedConversation.avatar,
        direction: "outgoing",
      });

      setCallPhase("calling");

      const peer = createPeerConnection("", stream);
      const offer = await peer.createOffer();

      await peer.setLocalDescription(offer);

      console.log("LOCAL OFFER CREATED:", peer.localDescription?.type);

      socket.emit("call:initiate", {
        conversationId: selectedConversation.id,
        receiverId: selectedConversation.participantId,
        callType,
        offer: peer.localDescription,
      });
    } catch (err: any) {
      console.error("Unable to start call:", err);

      cleanupCall();

      if (err?.name === "NotAllowedError") {
        setError("Microphone or camera permission was denied.");
      } else if (err?.name === "NotFoundError") {
        setError("No suitable microphone or camera was found.");
      } else {
        setError("Unable to start the call. Please try again.");
      }
    }
  };

  const handleAcceptCall = async () => {
    if (acceptingCallRef.current) return;

    const offer = incomingOfferRef.current;
    const callId = callIdRef.current;
    const activeCall = callInfo;

    if (!offer || !callId || !activeCall) return;

    acceptingCallRef.current = true;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: activeCall.callType === "video",
      });

      if (callIdRef.current !== callId) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      localStreamRef.current = stream;

      const peer = createPeerConnection(callId, stream);

      await peer.setRemoteDescription(
        new RTCSessionDescription(offer)
      );

      console.log("REMOTE OFFER APPLIED:", peer.signalingState);

      await flushPendingIceCandidates();

      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);

      console.log("LOCAL ANSWER CREATED:", peer.localDescription?.type);

      if (
        callIdRef.current !== callId ||
        peerConnectionRef.current !== peer
      ) {
        return;
      }

      socket.emit("call:accept", {
        callId,
        answer: peer.localDescription,
      });

      setCallPhase("connecting");
    } catch (err: any) {
      console.error("Unable to accept call:", err);

      if (callIdRef.current === callId) {
        socket.emit("call:reject", { callId });
        cleanupCall();
      }

      if (err?.name === "NotAllowedError") {
        setError("Microphone or camera permission was denied.");
      } else {
        setError("Unable to join the call. Please try again.");
      }
    } finally {
      acceptingCallRef.current = false;
    }
  };

  const refreshCallData = useCallback(
    (conversationId: string) => {
      window.setTimeout(() => {
        void fetchCallHistory(conversationId);
        void fetchConversations();
      }, 700);
    },
    [fetchCallHistory, fetchConversations]
  );

  const handleRejectCall = () => {
    const callId = callIdRef.current;
    const conversationId = activeCallConversationIdRef.current;

    if (callId) {
      socket.emit("call:reject", { callId });
    }

    cleanupCall();

    if (conversationId) {
      refreshCallData(conversationId);
    }
  };

  const handleEndCall = () => {
    const callId = callIdRef.current;
    const conversationId = activeCallConversationIdRef.current;

    if (callId && socket.connected) {
      socket.emit("call:end", { callId });
    }

    cleanupCall();

    if (conversationId) {
      refreshCallData(conversationId);
    }
  };

  const handleToggleMute = () => {
    const audioTracks = localStreamRef.current?.getAudioTracks() || [];

    const nextMuted = !isMuted;

    audioTracks.forEach((track) => {
      track.enabled = !nextMuted;
    });

    setIsMuted(nextMuted);
  };

  const handleToggleCamera = () => {
    const videoTracks = localStreamRef.current?.getVideoTracks() || [];

    const nextCameraOff = !isCameraOff;

    videoTracks.forEach((track) => {
      track.enabled = !nextCameraOff;
    });

    setIsCameraOff(nextCameraOff);
  };

  const handleLogout = async () => {
    if (callIdRef.current && socket.connected) {
      socket.emit("call:end", { callId: callIdRef.current });
    }

    cleanupCall();
    socket.disconnect();
    await logout();
    router.push("/login");
  };

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
      return;
    }

    if (user) {
      setPageLoading(false);
      fetchConversations();
    }
  }, [user, loading, router, fetchConversations]);

  useEffect(() => {
    if (!selectedId) return;

    setTypingUserId(null);
    fetchMessages(selectedId);
    fetchCallHistory(selectedId);
  }, [selectedId, fetchMessages, fetchCallHistory]);

  useEffect(() => {
    if (!user || !currentUserId) return;

    const token = localStorage.getItem("connectx_token");

    if (!token) return;

    socket.auth = { token };

    const handleNewMessage = (payload: any) => {
      const message = extractSocketMessage(payload);

      if (!message) {
        console.warn("Received an unsupported newMessage payload:", payload);
        return;
      }

      const conversationId = getId(message.conversationId);

      if (!conversationId) {
        console.warn("Incoming message has no conversation ID:", message);
        return;
      }

      console.log("Real-time message received:", message);

      addMessageToConversation(message);

      const senderId =
        typeof message.sender === "string"
          ? message.sender
          : message.sender?._id;

      if (
        senderId !== currentUserId &&
        conversationId === selectedIdRef.current
      ) {
        API.patch(`/messages/${conversationId}/read`).catch((err) => {
          console.error("Unable to mark messages as read:", err);
        });
      }

      fetchConversations();
    };

    const handleMessagesRead = (event: MessagesReadEvent) => {
      const readerId = event.readerId || event.userId || event.readBy;

      if (!readerId || readerId === currentUserId) return;

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === event.conversationId
            ? {
                ...conversation,
                messages: conversation.messages.map((message) =>
                  message.sender === "me"
                    ? { ...message, isSeen: true }
                    : message
                ),
              }
            : conversation
        )
      );
    };

    const handleMessageEdited = (event: MessageEditedEvent) => {
      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === event.conversationId
            ? {
                ...conversation,
                messages: conversation.messages.map((message) =>
                  message.id === event.messageId
                    ? {
                        ...message,
                        text: event.content,
                        isEdited: true,
                      }
                    : message
                ),
              }
            : conversation
        )
      );
    };

    const handleMessageDeleted = (event: MessageDeletedEvent) => {
      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === event.conversationId
            ? {
                ...conversation,
                messages: conversation.messages.map((message) =>
                  message.id === event.messageId
                    ? {
                        ...message,
                        text: event.content || "This message was deleted",
                        isDeletedForEveryone: true,
                        isEdited: false,
                      }
                    : message
                ),
              }
            : conversation
        )
      );
    };

    const handleUserStatusChanged = (event: UserStatusChangedEvent) => {
      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.participantId === event.userId
            ? {
                ...conversation,
                status: event.isOnline ? "online" : "offline",
                lastSeen: event.lastSeen || conversation.lastSeen,
              }
            : conversation
        )
      );
    };

    const handleUserTyping = (event: UserTypingEvent) => {
      if (
        event.conversationId === selectedIdRef.current &&
        event.userId !== currentUserId
      ) {
        setTypingUserId(event.isTyping ? event.userId : null);
      }
    };

    const handleCallInitiated = (event: {
      callId: string;
      receiverId: string;
      callType: CallType;
    }) => {
      callIdRef.current = event.callId;

      setCallInfo((previous) =>
        previous
          ? {
              ...previous,
              callId: event.callId,
            }
          : previous
      );

      console.log("CALL INITIATED ACKNOWLEDGED:", event.callId);

      flushPendingLocalCandidates();
    };

    const handleIncomingCall = (event: IncomingCallEvent) => {
      if (callPhase !== "idle" || callIdRef.current) {
        socket.emit("call:reject", { callId: event.callId });
        return;
      }

      const caller = conversations.find(
        (item) => item.participantId === event.callerId
      );

      activeCallConversationIdRef.current = event.conversationId;
      callIdRef.current = event.callId;
      incomingOfferRef.current = event.offer;

      console.log("INCOMING CALL RECEIVED:", event.callId);

      setCallInfo({
        callId: event.callId,
        callType: event.callType,
        peerName: caller?.name || "Incoming caller",
        peerAvatar: caller?.avatar || "",
        direction: "incoming",
      });

      setCallPhase("ringing");
    };

    const handleCallAccepted = async (event: CallAcceptedEvent) => {
      if (event.callId !== callIdRef.current) return;

      if (acceptedAnswerCallIdRef.current === event.callId) {
        console.warn("Duplicate call answer ignored:", event.callId);
        return;
      }

      const peer = peerConnectionRef.current;

      if (!peer) {
        console.warn("Call answer received without a peer connection.");
        return;
      }

      if (peer.signalingState === "stable") {
        if (peer.remoteDescription?.type === "answer") {
          acceptedAnswerCallIdRef.current = event.callId;
          console.warn("Call answer was already applied:", event.callId);
          return;
        }

        console.warn(
          "Ignoring call answer because the peer is not awaiting an answer:",
          peer.signalingState
        );
        return;
      }

      if (peer.signalingState !== "have-local-offer") {
        console.warn(
          "Unexpected WebRTC signalling state:",
          peer.signalingState
        );
        return;
      }

      acceptedAnswerCallIdRef.current = event.callId;

      try {
        await peer.setRemoteDescription(
          new RTCSessionDescription(event.answer)
        );

        if (
          callIdRef.current !== event.callId ||
          peerConnectionRef.current !== peer
        ) {
          return;
        }

        console.log("REMOTE ANSWER APPLIED:", peer.signalingState);

        await flushPendingIceCandidates();
        setCallPhase("connecting");
      } catch (err) {
        console.error("Unable to apply call answer:", err);

        if (callIdRef.current === event.callId) {
          setError("Unable to establish the call connection.");
          handleEndCall();
        }
      }
    };

    const handleCallConnected = () => {
      setCallPhase((previous) =>
        previous === "ringing" ? "connecting" : previous
      );
    };

    const handleCallRejected = () => {
      const conversationId = activeCallConversationIdRef.current;

      cleanupCall();

      if (conversationId) {
        refreshCallData(conversationId);
      }
    };

    const handleCallEnded = (event: CallEndedEvent) => {
      if (event.callId !== callIdRef.current) return;

      const conversationId = activeCallConversationIdRef.current;

      console.log("CALL ENDED EVENT:", event);

      cleanupCall();

      if (conversationId) {
        refreshCallData(conversationId);
      }
    };

    const handleCallError = (event: { message?: string }) => {
      const conversationId = activeCallConversationIdRef.current;

      setError(event.message || "Something went wrong with the call.");
      cleanupCall();

      if (conversationId) {
        refreshCallData(conversationId);
      }
    };

    // Corrected ICE candidate handler. There must be only one handler here.
    const handleCallIceCandidate = async (event: CallIceEvent) => {
      const activeCallId = callIdRef.current;

      if (!activeCallId || event.callId !== activeCallId) return;

      try {
        const remoteCandidate = new RTCIceCandidate(event.candidate);

        console.log("REMOTE ICE CANDIDATE RECEIVED:", {
          senderId: event.senderId,
          candidateType: remoteCandidate.type,
          protocol: remoteCandidate.protocol,
        });

        const peer = peerConnectionRef.current;

        if (!peer || !peer.remoteDescription) {
          pendingIceCandidatesRef.current.push(event.candidate);
          console.log("REMOTE ICE CANDIDATE QUEUED");
          return;
        }

        await peer.addIceCandidate(remoteCandidate);

        console.log("REMOTE ICE CANDIDATE ADDED SUCCESSFULLY");
      } catch (err) {
        console.error("Unable to add remote ICE candidate:", err);
      }
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("messagesRead", handleMessagesRead);
    socket.on("messageEdited", handleMessageEdited);
    socket.on("messageDeletedForEveryone", handleMessageDeleted);
    socket.on("userStatusChanged", handleUserStatusChanged);
    socket.on("userTyping", handleUserTyping);

    socket.on("call:initiated", handleCallInitiated);
    socket.on("call:incoming", handleIncomingCall);
    socket.on("call:accepted", handleCallAccepted);
    socket.on("call:connected", handleCallConnected);
    socket.on("call:rejected", handleCallRejected);
    socket.on("call:ended", handleCallEnded);
    socket.on("call:error", handleCallError);
    socket.on("call:ice-candidate", handleCallIceCandidate);

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("messagesRead", handleMessagesRead);
      socket.off("messageEdited", handleMessageEdited);
      socket.off("messageDeletedForEveryone", handleMessageDeleted);
      socket.off("userStatusChanged", handleUserStatusChanged);
      socket.off("userTyping", handleUserTyping);

      socket.off("call:initiated", handleCallInitiated);
      socket.off("call:incoming", handleIncomingCall);
      socket.off("call:accepted", handleCallAccepted);
      socket.off("call:connected", handleCallConnected);
      socket.off("call:rejected", handleCallRejected);
      socket.off("call:ended", handleCallEnded);
      socket.off("call:error", handleCallError);
      socket.off("call:ice-candidate", handleCallIceCandidate);
    };
  }, [
    user,
    currentUserId,
    addMessageToConversation,
    fetchConversations,
    fetchCallHistory,
    conversations,
    callPhase,
    cleanupCall,
    flushPendingIceCandidates,
    flushPendingLocalCandidates,
    refreshCallData,
  ]);

  useEffect(() => {
    if (!selectedId || !user) return;

    const joinSelectedConversation = () => {
      console.log("Joining conversation room:", selectedId);

      socket.emit("joinConversation", {
        conversationId: selectedId,
      });
    };

    if (socket.connected) {
      joinSelectedConversation();
    }

    socket.on("connect", joinSelectedConversation);

    return () => {
      socket.off("connect", joinSelectedConversation);

      if (socket.connected) {
        socket.emit("leaveConversation", {
          conversationId: selectedId,
        });
      }
    };
  }, [selectedId, user]);

  useEffect(() => {
    return () => {
      peerConnectionRef.current?.close();
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const filteredConversations = conversations.filter((conversation) =>
    conversation.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading || pageLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F8F7]">
        <div className="text-center">
          <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-[#12B8A6] border-t-transparent" />
          <p className="text-sm text-gray-500">Loading ConnectX...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-[100dvh] min-h-0 overflow-hidden bg-white">
      <div
        className={`h-full min-h-0 shrink-0 ${
          mobileChatOpen ? "hidden md:flex" : "flex"
        } w-full md:w-auto`}
      >
        <Sidebar
          conversations={filteredConversations}
          selectedId={selectedId}
          search={search}
          currentUserName={user?.username || "User"}
          onSelectChat={handleSelectChat}
          onSearchChange={setSearch}
          onNewChat={() => {
            setShowUsers(true);
            setMobileChatOpen(true);
            fetchUsers();
          }}
          onLogout={handleLogout}
        />
      </div>

      <main
        className={`${
          mobileChatOpen ? "flex" : "hidden md:flex"
        } min-w-0 min-h-0 flex-1 flex-col`}
      >
        {error && (
          <div className="flex items-center justify-between bg-red-50 px-4 py-2 text-sm text-red-600">
            <span>{error}</span>

            <button
              onClick={() => setError("")}
              className="ml-3 font-semibold"
            >
              ×
            </button>
          </div>
        )}

        {showUsers ? (
          <div className="flex-1 overflow-y-auto bg-[#F3F8F7] p-4 md:p-8">
            <div className="mx-auto max-w-xl rounded-2xl bg-white p-5 shadow-sm md:p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-800">
                  Start a new chat
                </h2>

                <button
                  onClick={() => {
                    setShowUsers(false);
                    setMobileChatOpen(false);
                  }}
                  className="rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100"
                >
                  Back
                </button>
              </div>

              {usersLoading ? (
                <p className="py-6 text-center text-gray-500">
                  Loading users...
                </p>
              ) : users.length === 0 ? (
                <p className="py-6 text-center text-gray-500">
                  No other users found.
                </p>
              ) : (
                <div className="space-y-2">
                  {users.map((item) => (
                    <button
                      key={item._id}
                      onClick={() => handleNewChat(item._id)}
                      className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-[#F3F8F7]"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#DDF3F0] font-semibold text-[#087F73]">
                        {item.username?.charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-800">
                          {item.username}
                        </p>

                        <p className="truncate text-sm text-gray-500">
                          {item.email}
                        </p>
                      </div>

                      <span className="text-xs text-[#087F73]">
                        Start chat
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : selectedConversation ? (
          <>
            <div className="flex min-w-0 items-center bg-white">
              <button
                type="button"
                onClick={() => setMobileChatOpen(false)}
                aria-label="Back to chats"
                className="flex h-[78px] w-11 shrink-0 items-center justify-center text-[#087F73] hover:bg-[#F3F8F7] md:hidden"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>

              <div className="min-w-0 flex-1">
                <ChatHeader
                  name={selectedConversation.name}
                  avatar={selectedConversation.avatar}
                  status={selectedConversation.status}
                  lastSeen={selectedConversation.lastSeen ?? undefined}
                  email={selectedConversation.email}
                  onDeleteChat={handleDeleteChat}
                  onVoiceCall={() => handleStartCall("audio")}
                  onVideoCall={() => handleStartCall("video")}
                />
              </div>
            </div>

            <MessageList
              messages={selectedConversation.messages}
              calls={selectedConversation.calls}
              onEditMessage={handleEditMessage}
              onDeleteMessageForMe={handleDeleteMessageForMe}
              onDeleteMessageForEveryone={
                handleDeleteMessageForEveryone
              }
            />

            {typingUserId && (
              <div className="bg-[#F3F8F7] px-6 pb-2 text-xs italic text-gray-500">
                {selectedConversation.name} is typing...
              </div>
            )}

            <MessageInput
              conversationId={selectedConversation.id}
              onSendMessage={handleSendMessage}
              onTypingStart={handleTypingStart}
              onTypingStop={handleTypingStop}
            />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center bg-[#F3F8F7] px-6 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#DDF3F0] text-3xl text-[#087F73]">
              C
            </div>

            <h2 className="text-xl font-semibold text-gray-700">
              Welcome to ConnectX
            </h2>

            <p className="mt-2 max-w-sm text-sm text-gray-500">
              Select a conversation or start a new chat to begin messaging.
            </p>
          </div>
        )}
      </main>

      {/* Call interface */}
      {callPhase !== "idle" && callInfo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#071B20]/95 p-4">
          <div className="relative flex h-full max-h-[850px] w-full max-w-3xl flex-col items-center justify-between overflow-hidden rounded-3xl bg-[#102B32] px-5 py-8 text-white shadow-2xl">
            {callInfo.callType === "video" && remoteStream && (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="absolute inset-0 h-full w-full bg-black object-cover"
              />
            )}

            {callInfo.callType === "audio" && (
              <audio
                ref={remoteAudioRef}
                autoPlay
                playsInline
                className="hidden"
              />
            )}

            <div className="relative z-10 flex w-full flex-col items-center text-center">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/60">
                ConnectX {callInfo.callType === "video" ? "video" : "voice"} call
              </p>

              {callPhase === "ringing" && (
                <p className="mt-3 text-sm text-white/70">
                  Incoming call
                </p>
              )}

              {callPhase === "calling" && (
                <p className="mt-3 text-sm text-white/70">
                  Calling...
                </p>
              )}

              {callPhase === "connecting" && (
                <p className="mt-3 text-sm text-white/70">
                  Connecting...
                </p>
              )}

              {callPhase === "connected" && (
                <p className="mt-3 text-sm text-[#6EE7B7]">
                  Connected
                </p>
              )}

              {(!remoteStream || callInfo.callType === "audio") && (
                <div className="mt-10 flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-white/10 bg-[#DDF3F0] text-4xl font-semibold text-[#087F73] shadow-xl">
                  {callInfo.peerAvatar ? (
                    <img
                      src={callInfo.peerAvatar}
                      alt={callInfo.peerName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    callInfo.peerName.charAt(0).toUpperCase()
                  )}
                </div>
              )}

              <h2 className="mt-5 text-2xl font-semibold">
                {callInfo.peerName}
              </h2>
            </div>

            {callInfo.callType === "video" && localStreamRef.current && (
              <div className="absolute bottom-28 right-4 z-20 h-32 w-24 overflow-hidden rounded-xl border border-white/30 bg-black shadow-lg sm:bottom-32 sm:right-6 sm:h-40 sm:w-28">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />

                {isCameraOff && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#18383D] text-xs">
                    Camera off
                  </div>
                )}
              </div>
            )}

            {/* Call controls */}
            <div className="relative z-30 flex w-full items-center justify-center gap-5">
              {callPhase === "ringing" ? (
                <>
                  <button
                    type="button"
                    onClick={handleRejectCall}
                    aria-label="Decline call"
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg transition hover:bg-red-600"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-7 w-7 rotate-[135deg]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.92a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={handleAcceptCall}
                    aria-label="Accept call"
                    disabled={acceptingCallRef.current}
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-[#12B886] text-white shadow-lg transition hover:bg-[#0FA477] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-7 w-7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.92a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={
                      isMuted ? "Unmute microphone" : "Mute microphone"
                    }
                    title={
                      isMuted ? "Unmute microphone" : "Mute microphone"
                    }
                    className={`flex h-14 w-14 items-center justify-center rounded-full transition ${
                      isMuted
                        ? "bg-white text-[#102B32]"
                        : "bg-white/15 text-white hover:bg-white/25"
                    }`}
                  >
                    {isMuted ? (
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9 9v3a3 3 0 0 0 5.12 2.12" />
                        <path d="M15 9V5a3 3 0 0 0-5.83-1" />
                        <path d="M5 10v2a7 7 0 0 0 11.95 4.95" />
                        <path d="M19 10v2a7 7 0 0 1-.45 2.45" />
                        <path d="M12 19v3" />
                        <path d="M8 22h8" />
                        <path d="m2 2 20 20" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="9" y="2" width="6" height="12" rx="3" />
                        <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
                        <path d="M12 19v3" />
                        <path d="M8 22h8" />
                      </svg>
                    )}
                  </button>

                  {callInfo.callType === "video" && (
                    <button
                      type="button"
                      onClick={handleToggleCamera}
                      aria-label={
                        isCameraOff ? "Turn camera on" : "Turn camera off"
                      }
                      title={
                        isCameraOff ? "Turn camera on" : "Turn camera off"
                      }
                      className={`flex h-14 w-14 items-center justify-center rounded-full transition ${
                        isCameraOff
                          ? "bg-white text-[#102B32]"
                          : "bg-white/15 text-white hover:bg-white/25"
                      }`}
                    >
                      {isCameraOff ? (
                        <svg
                          viewBox="0 0 24 24"
                          className="h-6 w-6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="m2 2 20 20" />
                          <path d="M10.66 6H14a2 2 0 0 1 2 2v1l5-3v12l-3.2-1.92" />
                          <path d="M6.5 6.5A2 2 0 0 0 5 8v8a2 2 0 0 0 2 2h9a2 2 0 0 0 1.5-.68" />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          className="h-6 w-6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect x="3" y="6" width="13" height="12" rx="2" />
                          <path d="m16 10 5-3v10l-5-3" />
                        </svg>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleEndCall}
                    aria-label="End call"
                    title="End call"
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg transition hover:bg-red-600"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-7 w-7 rotate-[135deg]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.92a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}