
"use client";

import { useEffect, useRef, useState } from "react";

interface ChatHeaderProps {
  name: string;
  avatar: string;
  status: "online" | "offline";
  lastSeen?: string;
  email?: string;
  onVoiceCall?: () => void;
  onVideoCall?: () => void;
  onDeleteChat?: () => void;
}

function formatLastSeen(value?: string): string {
  if (!value) return "";

  const date = new Date(value);

  // Preserve an already formatted value if it isn't a valid date.
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const now = new Date();

  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);

  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  const time = date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  if (sameDay) return `today at ${time}`;

  if (isYesterday) return `yesterday at ${time}`;

  const formattedDate = date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return `${formattedDate} at ${time}`;
}

function ProfileAvatar({
  avatar,
  name,
  size = "normal",
}: {
  avatar: string;
  name: string;
  size?: "normal" | "large";
}) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [avatar]);

  const dimension =
    size === "large" ? "h-24 w-24" : "h-11 w-11";

  const initial = name?.trim().charAt(0).toUpperCase() || "U";

  const validImage =
    avatar?.startsWith("http://") ||
    avatar?.startsWith("https://");

  return (
    <div
      className={`flex ${dimension} shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#DDF3F0] font-semibold text-[#087F73]`}
    >
      {validImage && !imageError ? (
        <img
          src={avatar}
          alt={`${name} profile picture`}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
          onError={() => setImageError(true)}
        />
      ) : (
        <span className={size === "large" ? "text-3xl" : "text-lg"}>
          {initial}
        </span>
      )}
    </div>
  );
}

export default function ChatHeader({
  name,
  avatar,
  status,
  lastSeen,
  email,
  onVoiceCall,
  onVideoCall,
  onDeleteChat,
}: ChatHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setShowContact(false);
        setShowDeleteConfirm(false);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleDelete = () => {
    setShowDeleteConfirm(false);
    setMenuOpen(false);
    onDeleteChat?.();
  };

  const formattedLastSeen = formatLastSeen(lastSeen);

  return (
    <>
      <header className="relative z-20 flex h-[78px] w-full shrink-0 items-center justify-between border-b border-[#E7EFED] bg-white px-4 sm:px-6">
        {/* Contact information */}
        <div className="flex min-w-0 items-center gap-3">
          <ProfileAvatar avatar={avatar} name={name} />

          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-semibold text-[#173B3A] sm:text-base">
              {name}
            </h2>

            <p className="mt-0.5 truncate text-[11px] text-[#81918E] sm:text-xs">
              {formattedLastSeen
                ? `Last seen ${formattedLastSeen}`
                : status === "online"
                  ? "Online"
                  : "Offline"}
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <button
            type="button"
            onClick={onVoiceCall}
            disabled={!onVoiceCall}
            title="Voice call"
            aria-label="Voice call"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#087F73] transition hover:bg-[#EDF8F5] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 11.19 18a19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.09 3.18 2 2 0 0 1 4.08 1h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.05 8.9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69A2 2 0 0 1 22 16.92z" />
            </svg>
          </button>

          <button
            type="button"
            onClick={onVideoCall}
            disabled={!onVideoCall}
            title="Video call"
            aria-label="Video call"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#087F73] transition hover:bg-[#EDF8F5] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="6" width="13" height="12" rx="2" />
              <path d="m16 10 5-3v10l-5-3" />
            </svg>
          </button>

          {/* Three-dot menu */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((previous) => !previous)}
              title="More options"
              aria-label="More options"
              aria-expanded={menuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#58716D] transition hover:bg-[#EDF8F5]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="currentColor"
              >
                <circle cx="12" cy="5" r="1.8" />
                <circle cx="12" cy="12" r="1.8" />
                <circle cx="12" cy="19" r="1.8" />
              </svg>
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-12 z-50 w-48 overflow-hidden rounded-xl border border-[#E5EEEB] bg-white py-2 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setShowContact(true);
                  }}
                  className="w-full px-4 py-3 text-left text-sm text-[#24433F] transition hover:bg-[#F1F8F6]"
                >
                  View contact
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setShowDeleteConfirm(true);
                  }}
                  className="w-full px-4 py-3 text-left text-sm text-red-600 transition hover:bg-red-50"
                >
                  Delete chat
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Contact information modal */}
      {showContact && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowContact(false);
            }
          }}
        >
          <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#087F73] px-5 py-4">
              <h3 className="font-semibold text-white">
                Contact info
              </h3>

              <button
                type="button"
                onClick={() => setShowContact(false)}
                className="text-2xl leading-none text-white"
                aria-label="Close contact info"
              >
                ×
              </button>
            </div>

            <div className="p-6 text-center">
              <div className="mx-auto flex justify-center">
                <ProfileAvatar
                  avatar={avatar}
                  name={name}
                  size="large"
                />
              </div>

              <h3 className="mt-4 break-words text-xl font-semibold text-[#173B3A]">
                {name}
              </h3>

              {email && (
                <p className="mt-1 break-all text-sm text-[#81918E]">
                  {email}
                </p>
              )}

              <p className="mt-3 text-sm text-[#087F73]">
                {status === "online" ? "Online" : "Offline"}
              </p>

              {formattedLastSeen && (
                <p className="mt-1 text-xs text-[#81918E]">
                  Last seen {formattedLastSeen}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowDeleteConfirm(false);
            }
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-[#173B3A]">
              Delete this chat?
            </h3>

            <p className="mt-3 text-sm leading-6 text-[#71817E]">
              This chat will be removed from your chat list. It will not
              be deleted from the other person&apos;s account.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-[#526A66] transition hover:bg-[#F1F6F4]"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
              >
                Delete chat
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
