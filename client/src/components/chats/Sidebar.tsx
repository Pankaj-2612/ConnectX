
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

interface Conversation {
  id: string;
  name: string;
  avatar: string;
  status: "online" | "offline";
  lastMessage: string;
  lastActivityAt?: string | Date;
}

interface SidebarProps {
  conversations: Conversation[];
  selectedId: string | null;
  search: string;
  currentUserName: string;
  onSelectChat: (id: string) => void;
  onSearchChange: (value: string) => void;
  onNewChat: () => void;
  onLogout: () => void;
}

function Avatar({
  src,
  name,
  size = "normal",
}: {
  src?: string;
  name: string;
  size?: "normal" | "small";
}) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [src]);

  const dimension =
    size === "small" ? "h-10 w-10" : "h-[49px] w-[49px]";

  const initial = name?.trim().charAt(0).toUpperCase() || "?";

  return (
    <div
      className={`relative flex ${dimension} shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#DDF3F0] font-semibold text-[#087F73]`}
    >
      {src && src.startsWith("http") && !imageFailed ? (
        <img
          src={src}
          alt={`${name}'s profile`}
          className="h-full w-full rounded-full object-cover"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}

function formatActivityTime(value?: string | Date): string {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();

  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) return "Yesterday";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function ActivityPreview({ message }: { message: string }) {
  const value = (message || "").toLowerCase();

  const isVideo = value.includes("video call");
  const isCall =
    isVideo ||
    value.includes("voice call") ||
    value.includes("missed call") ||
    value.includes("call declined") ||
    value.includes("declined call") ||
    value.includes("user busy") ||
    value.includes("call failed") ||
    value.includes("unanswered");

  const isMissed =
    value.includes("missed") ||
    value.includes("declined") ||
    value.includes("busy") ||
    value.includes("failed") ||
    value.includes("unanswered");

  if (!isCall) {
    return (
      <span className="block w-full min-w-0 truncate text-[13px] text-[#667781]">
        {message || "Start a conversation"}
      </span>
    );
  }

  return (
    <span
      className={`flex w-full min-w-0 items-center gap-1 overflow-hidden text-[13px] ${
        isMissed ? "text-[#EA4335]" : "text-[#667781]"
      }`}
    >
      {isVideo ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-[15px] w-[15px] shrink-0"
        >
          <rect x="3" y="6" width="13" height="12" rx="2" />
          <path d="m16 10 5-3v10l-5-3" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-[15px] w-[15px] shrink-0"
        >
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.92a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69A2 2 0 0 1 22 16.92z" />
        </svg>
      )}

      <span className="block min-w-0 flex-1 truncate">
        {message}
      </span>
    </span>
  );
}

export default function Sidebar({
  conversations,
  selectedId,
  search,
  currentUserName,
  onSelectChat,
  onSearchChange,
  onNewChat,
  onLogout,
}: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const isChatsPage = pathname === "/";
  const isUpdatesPage = pathname === "/updates";
  const isCallsPage = pathname === "/calls";

  return (
    <aside className="flex h-full min-h-0 w-full min-w-0 max-w-full shrink-0 flex-col overflow-x-hidden border-r border-[#E7ECEF] bg-white md:w-[420px]">
      {/* Brand header */}
      <div className="flex shrink-0 items-center justify-between px-5 pb-4 pt-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00B894] to-[#078F78] text-xl font-bold text-white shadow-sm">
            C
          </div>

          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-[#102A36]">
              ConnectX
            </h1>
            <p className="text-[11px] font-medium text-[#819098]">
              Stay connected
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          aria-label="New chat"
          title="New chat"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#526873] transition hover:bg-[#EAF7F4] hover:text-[#009B7D]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-6 w-6"
          >
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* Navigation */}
      <div className="grid shrink-0 grid-cols-3 border-b border-[#E9EEF0] px-2">
        <button
          type="button"
          onClick={() => router.push("/")}
          className={`flex items-center justify-center gap-2 border-b-[3px] py-3 text-sm font-semibold transition ${
            isChatsPage
              ? "border-[#00A884] text-[#009B7D]"
              : "border-transparent text-[#71818A] hover:bg-[#F5F8F8]"
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[19px] w-[19px]">
            <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
          </svg>
          Chats
        </button>

        <button
          type="button"
          onClick={() => router.push("/updates")}
          className={`flex items-center justify-center gap-2 border-b-[3px] py-3 text-sm font-semibold transition ${
            isUpdatesPage
              ? "border-[#00A884] text-[#009B7D]"
              : "border-transparent text-[#71818A] hover:bg-[#F5F8F8]"
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[19px] w-[19px]">
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="5.5" />
            <circle cx="12" cy="12" r="2" />
          </svg>
          Updates
        </button>

        <button
          type="button"
          onClick={() => router.push("/calls")}
          className={`flex items-center justify-center gap-2 border-b-[3px] py-3 text-sm font-semibold transition ${
            isCallsPage
              ? "border-[#00A884] text-[#009B7D]"
              : "border-transparent text-[#71818A] hover:bg-[#F5F8F8]"
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[19px] w-[19px]">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.68 2.8a2 2 0 0 1-.45 2.11L8.07 9.93a16 16 0 0 0 6 6l1.3-1.27a2 2 0 0 1 2.11-.45c.9.33 1.84.56 2.8.68A2 2 0 0 1 22 16.92z" />
          </svg>
          Calls
        </button>
      </div>

      {/* Search */}
      <div className="shrink-0 px-4 pb-3 pt-4">
        <div className="flex h-11 min-w-0 items-center gap-3 rounded-xl border border-transparent bg-[#F2F5F6] px-3 transition focus-within:border-[#B8E5DA] focus-within:bg-white">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-[18px] w-[18px] shrink-0 text-[#71818A]"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m16 16 4 4" strokeLinecap="round" />
          </svg>

          <input
            type="text"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search or start a new chat"
            aria-label="Search conversations"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-[#102A36] outline-none placeholder:text-[#829198]"
          />

          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="shrink-0 text-lg leading-none text-[#71818A] hover:text-[#102A36]"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Chat heading */}
      <div className="flex shrink-0 items-center justify-between px-5 py-3">
        <h2 className="text-[15px] font-bold text-[#102A36]">
          Chats
        </h2>

        <span className="text-xs text-[#819098]">
          {conversations.length}{" "}
          {conversations.length === 1 ? "conversation" : "conversations"}
        </span>
      </div>

      {/* Conversation list */}
      <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
        {conversations.length > 0 ? (
          conversations.map((conversation) => {
            const isSelected = selectedId === conversation.id;
            const activityTime = formatActivityTime(
              conversation.lastActivityAt
            );

            return (
              <button
                key={conversation.id}
                type="button"
                onClick={() => onSelectChat(conversation.id)}
                className={`group flex w-full min-w-0 items-center gap-3 overflow-hidden px-4 py-3 text-left transition ${
                  isSelected
                    ? "bg-[#EAF7F4]"
                    : "hover:bg-[#F6F9F9]"
                }`}
              >
                <div className="relative shrink-0">
                  <Avatar
                    src={conversation.avatar}
                    name={conversation.name}
                  />

                  {conversation.status === "online" && (
                    <span className="absolute bottom-0 right-0 h-[13px] w-[13px] rounded-full border-[2px] border-white bg-[#25D366]" />
                  )}
                </div>

                <div className="min-w-0 flex-1 overflow-hidden border-b border-[#F0F3F4] pb-3 pt-1">
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <p
                      title={conversation.name}
                      className="min-w-0 flex-1 truncate text-[15px] font-semibold text-[#102A36]"
                    >
                      {conversation.name}
                    </p>

                    <span className="max-w-[75px] shrink-0 truncate text-right text-[11px] text-[#819098]">
                      {activityTime}
                    </span>
                  </div>

                  <div className="mt-1 min-w-0 overflow-hidden">
                    <ActivityPreview message={conversation.lastMessage} />
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF7F4]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="h-8 w-8 text-[#009B7D]"
              >
                <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
              </svg>
            </div>

            <p className="text-sm font-semibold text-[#102A36]">
              {search ? "No chats found" : "No conversations yet"}
            </p>

            <p className="mt-1 text-xs text-[#819098]">
              {search
                ? "Try searching with another name."
                : "Start a conversation with someone."}
            </p>

            {!search && (
              <button
                type="button"
                onClick={onNewChat}
                className="mt-5 rounded-xl bg-[#00A884] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#008F72]"
              >
                Start a new chat
              </button>
            )}
          </div>
        )}
      </div>

      {/* Account footer */}
      <div className="flex shrink-0 items-center justify-between border-t border-[#E9EEF0] bg-white px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#102A36]">
            {currentUserName}
          </p>
          <p className="text-[11px] text-[#819098]">
            My account
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          aria-label="Logout"
          title="Logout"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#71818A] transition hover:bg-red-50 hover:text-red-500"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-5 w-5"
          >
            <path
              d="M10 17l5-5-5-5M15 12H3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M12 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </aside>
  );
}