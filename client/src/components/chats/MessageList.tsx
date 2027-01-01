
"use client";

import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";

export interface Message {
  id: string;
  text: string;
  sender: "me" | "other";
  time: string;
  createdAt?: string | Date;
  isSeen?: boolean;
  isEdited?: boolean;
  isDeletedForEveryone?: boolean;
}

export interface CallEntry {
  id: string;
  callType: "audio" | "video";
  status:
    | "ringing"
    | "answered"
    | "rejected"
    | "missed"
    | "ended"
    | "failed";
  direction: "incoming" | "outgoing";
  startedAt: string | Date;
  duration?: number;
  endReason?: string;
}

interface MessageListProps {
  messages: Message[];
  calls?: CallEntry[];
  onEditMessage?: (messageId: string, content: string) => void;
  onDeleteMessageForMe?: (messageId: string) => void;
  onDeleteMessageForEveryone?: (messageId: string) => void;
}

function getDateKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function getDateLabel(dateValue?: string | Date): string | null {
  if (!dateValue) return null;

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return null;

  const today = new Date();

  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (getDateKey(date) === getDateKey(today)) {
    return "Today";
  }

  if (getDateKey(date) === getDateKey(yesterday)) {
    return "Yesterday";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatDuration(seconds = 0): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function CallIcon({
  callType,
  direction,
  missed,
}: {
  callType: "audio" | "video";
  direction: "incoming" | "outgoing";
  missed: boolean;
}) {
  const color = missed ? "#EA4335" : "#087F73";

  return (
    <div
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0F5F3]"
      style={{ color }}
    >
      {callType === "video" ? (
        <svg
          viewBox="0 0 24 24"
          className="h-[21px] w-[21px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="6" width="13" height="12" rx="2" />
          <path d="m16 10 5-3v10l-5-3" />
          {missed && <path d="m5 5 14 14" />}
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          className={`h-[21px] w-[21px] ${
            direction === "outgoing" ? "rotate-[135deg]" : ""
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.92a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69A2 2 0 0 1 22 16.92z" />
        </svg>
      )}
    </div>
  );
}

function CallCard({ call }: { call: CallEntry }) {
  const isMissed = call.status === "missed";
  const isRejected = call.status === "rejected";
  const isFailed = call.status === "failed";
  const isVideo = call.callType === "video";

  const reason = (call.endReason || "").toLowerCase();

  const isBusy =
    reason.includes("busy") ||
    reason.includes("already_in_call") ||
    reason.includes("already in call");

  const isOutgoing = call.direction === "outgoing";

  let title = isVideo ? "Video call" : "Voice call";
  let subtitle = "";

  if (isBusy) {
    subtitle = "User busy";
  } else if (isMissed) {
    subtitle = isOutgoing ? "No answer" : "Missed";
  } else if (isRejected) {
    subtitle = isOutgoing ? "Call declined" : "Declined";
  } else if (isFailed) {
    subtitle = "Call failed";
  } else if (call.status === "ringing") {
    subtitle = isOutgoing ? "Outgoing" : "Incoming";
  } else if (call.status === "answered" || call.status === "ended") {
    subtitle =
      call.duration && call.duration > 0
        ? formatDuration(call.duration)
        : "Connected";
  }

  const isUnsuccessful = isMissed || isRejected || isFailed || isBusy;

  const validDate = new Date(call.startedAt);
  const timestamp = Number.isNaN(validDate.getTime())
    ? ""
    : validDate.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

  return (
    <div
      className={`my-2 flex ${
        isOutgoing ? "justify-end" : "justify-start"
      }`}
    >
      <div className="flex w-full max-w-[290px] items-center gap-3 rounded-xl border border-[#E7EDEA] bg-white px-3 py-3 shadow-[0_1px_1px_rgba(0,0,0,0.04)]">
        <CallIcon
          callType={call.callType}
          direction={call.direction}
          missed={isUnsuccessful}
        />

        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium leading-5 text-[#202C33]">
            {title}
          </p>

          <div className="mt-0.5 flex items-center gap-1.5">
            {isOutgoing && !isUnsuccessful && (
              <svg
                viewBox="0 0 16 16"
                className="h-3.5 w-3.5 shrink-0 text-[#087F73]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 8h9M8 4l4 4-4 4" />
              </svg>
            )}

            {!isOutgoing && !isUnsuccessful && (
              <svg
                viewBox="0 0 16 16"
                className="h-3.5 w-3.5 shrink-0 text-[#087F73]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M13 8H4m4 4L4 8l4-4" />
              </svg>
            )}

            <p
              className={`truncate text-xs ${
                isUnsuccessful ? "font-medium text-[#EA4335]" : "text-[#667781]"
              }`}
            >
              {subtitle}
            </p>
          </div>
        </div>

        <span className="shrink-0 self-end text-[10px] text-[#8696A0]">
          {timestamp}
        </span>
      </div>
    </div>
  );
}

export default function MessageList({
  messages,
  calls = [],
  onEditMessage,
  onDeleteMessageForMe,
  onDeleteMessageForEveryone,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  const timeline = [
    ...messages.map((message) => ({
      type: "message" as const,
      id: message.id,
      date: message.createdAt
        ? new Date(message.createdAt)
        : new Date(0),
      message,
    })),
    ...calls.map((call) => ({
      type: "call" as const,
      id: call.id,
      date: new Date(call.startedAt),
      call,
    })),
  ].sort((a, b) => a.date.getTime() - b.date.getTime());

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, calls]);

  let previousDateKey = "";

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#F3F8F7] px-4 py-6 sm:px-6">
      {timeline.length === 0 ? (
        <div className="flex h-full items-center justify-center">
          <div className="text-center">
            <div className="mb-3 text-4xl">💬</div>

            <p className="font-medium text-gray-600">
              No messages yet
            </p>

            <p className="mt-1 text-sm text-gray-400">
              Start a conversation!
            </p>
          </div>
        </div>
      ) : (
        timeline.map((item) => {
          const currentDateKey =
            item.date.getTime() > 0 &&
            !Number.isNaN(item.date.getTime())
              ? getDateKey(item.date)
              : "";

          const showDateSeparator =
            currentDateKey !== "" &&
            currentDateKey !== previousDateKey;

          if (currentDateKey) {
            previousDateKey = currentDateKey;
          }

          return (
            <div key={`${item.type}-${item.id}`}>
              {showDateSeparator && (
                <div className="my-5 flex justify-center">
                  <span className="rounded-lg bg-[#E2EFEB] px-3 py-1.5 text-xs font-medium text-gray-600 shadow-sm">
                    {getDateLabel(item.date)}
                  </span>
                </div>
              )}

              {item.type === "message" ? (
                <MessageBubble
                  message={item.message}
                  onEdit={onEditMessage}
                  onDeleteForMe={onDeleteMessageForMe}
                  onDeleteForEveryone={onDeleteMessageForEveryone}
                />
              ) : (
                <CallCard call={item.call} />
              )}
            </div>
          );
        })
      )}

      <div ref={bottomRef} />
    </div>
  );
}
