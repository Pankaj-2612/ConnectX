
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";
import API from "@/services/api";

interface Participant {
  _id?: string;
  username?: string;
  avatar?: string;
}

type CallParticipant = Participant | string | null;

interface ApiCall {
  _id: string;
  caller: CallParticipant;
  receiver: CallParticipant;
  callType: "audio" | "video";
  status:
    | "ringing"
    | "answered"
    | "rejected"
    | "missed"
    | "ended"
    | "failed";
  startedAt?: string;
  createdAt?: string;
  duration?: number;
}

interface CallRecord {
  id: string;
  name: string;
  avatar?: string;
  type: "audio" | "video";
  direction: "incoming" | "outgoing" | "missed";
  date: string;
  duration: number;
}

function getParticipantId(participant: CallParticipant): string {
  if (!participant) return "";
  return typeof participant === "string"
    ? participant
    : participant._id || "";
}

function getParticipantDetails(
  participant: CallParticipant
): Participant {
  return participant && typeof participant === "object"
    ? participant
    : {};
}

function formatCallDate(value?: string): string {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const isYesterday =
    date.toDateString() === yesterday.toDateString();

  const time = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (isToday) return `Today, ${time}`;
  if (isYesterday) return `Yesterday, ${time}`;

  return `${date.toLocaleDateString([], {
    day: "numeric",
    month: "short",
    year:
      date.getFullYear() !== now.getFullYear()
        ? "numeric"
        : undefined,
  })}, ${time}`;
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "";

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes === 0) {
    return `${remainingSeconds}s`;
  }

  return `${minutes}m ${remainingSeconds}s`;
}

export default function CallsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [filter, setFilter] = useState<"all" | "missed">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setCalls([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchCallHistory = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await API.get("/calls");

        if (cancelled) return;

        const apiCalls: ApiCall[] = response.data.calls || [];

        const formattedCalls: CallRecord[] = apiCalls.map(
          (call) => {
            const callerId = getParticipantId(call.caller);
            const isCaller = callerId === user._id;

            const otherParticipant = isCaller
              ? call.receiver
              : call.caller;

            const otherUser =
              getParticipantDetails(otherParticipant);

            const direction: CallRecord["direction"] =
              call.status === "missed"
                ? "missed"
                : isCaller
                  ? "outgoing"
                  : "incoming";

            return {
              id: call._id,
              name: otherUser.username || "Unknown user",
              avatar: otherUser.avatar,
              type: call.callType,
              direction,
              date: formatCallDate(
                call.startedAt || call.createdAt
              ),
              duration: call.duration || 0,
            };
          }
        );

        setCalls(formattedCalls);
      } catch (err) {
        console.error("Failed to fetch call history:", err);

        if (!cancelled) {
          setError(
            "Unable to load your call history. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchCallHistory();

    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const filteredCalls =
    filter === "missed"
      ? calls.filter((call) => call.direction === "missed")
      : calls;

  return (
    <main className="flex h-screen w-full overflow-hidden bg-[#f7f9f8] text-[#172b2b]">
      <section className="mx-auto flex h-full w-full max-w-5xl flex-col bg-white shadow-sm">

        {/* Header */}
        <header className="flex items-center justify-between border-b border-gray-100 px-5 py-5 sm:px-8">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Calls
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Your recent voice and video calls
            </p>
          </div>

          <button
            onClick={() => router.push("/")}
            className="rounded-full bg-[#e7f7f3] px-4 py-2 text-sm font-medium text-[#087f70] transition hover:bg-[#d7f1e9]"
          >
            Back to chats
          </button>
        </header>

        {/* Filters */}
        <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-4 sm:px-8">
          <button
            onClick={() => setFilter("all")}
            className={`rounded-full px-5 py-2 text-sm font-medium transition ${
              filter === "all"
                ? "bg-[#087f70] text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All
          </button>

          <button
            onClick={() => setFilter("missed")}
            className={`rounded-full px-5 py-2 text-sm font-medium transition ${
              filter === "missed"
                ? "bg-[#087f70] text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Missed
          </button>
        </div>

        {/* Call list */}
        <div className="flex-1 overflow-y-auto">

          {/* Loading */}
          {loading && (
            <div className="flex h-full min-h-[350px] flex-col items-center justify-center">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#d9eee8] border-t-[#087f70]" />

              <p className="mt-4 text-sm text-gray-500">
                Loading your calls...
              </p>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="flex h-full min-h-[350px] flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 8v4" />
                  <path d="M12 16h.01" />
                  <circle cx="12" cy="12" r="10" />
                </svg>
              </div>

              <h2 className="text-lg font-semibold text-gray-800">
                Something went wrong
              </h2>

              <p className="mt-2 max-w-sm text-sm text-gray-500">
                {error}
              </p>

              <button
                onClick={() => window.location.reload()}
                className="mt-5 rounded-lg bg-[#087f70] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#066b5e]"
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && filteredCalls.length === 0 && (
            <div className="flex h-full min-h-[350px] flex-col items-center justify-center px-6 text-center">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#eaf7f3]">
                <svg
                  width="34"
                  height="34"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#087f70"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.92a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69A2 2 0 0 1 22 16.92Z" />
                </svg>
              </div>

              <h2 className="text-lg font-semibold text-gray-800">
                {filter === "missed"
                  ? "No missed calls"
                  : "No calls yet"}
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
                {filter === "missed"
                  ? "You don't have any missed calls."
                  : "Your voice and video call history will appear here when you start making calls."}
              </p>

              <button
                onClick={() => router.push("/")}
                className="mt-6 rounded-lg bg-[#087f70] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#066b5e]"
              >
                Start a conversation
              </button>
            </div>
          )}

          {/* Actual call records */}
          {!loading && !error && filteredCalls.length > 0 && (
            <div className="divide-y divide-gray-100">
              {filteredCalls.map((call) => (
                <div
                  key={call.id}
                  className="flex items-center gap-4 px-5 py-4 transition hover:bg-gray-50 sm:px-8"
                >
                  {/* Avatar */}
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e5f3ef] font-semibold text-[#087f70]">
                    {call.avatar ? (
                      <img
                        src={call.avatar}
                        alt={call.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      call.name.charAt(0).toUpperCase()
                    )}
                  </div>

                  {/* User and call details */}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate font-medium ${
                        call.direction === "missed"
                          ? "text-red-600"
                          : "text-gray-800"
                      }`}
                    >
                      {call.name}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        {call.direction === "incoming" && (
                          <span className="font-bold text-green-600">
                            ↙
                          </span>
                        )}

                        {call.direction === "outgoing" && (
                          <span className="font-bold text-[#087f70]">
                            ↗
                          </span>
                        )}

                        {call.direction === "missed" && (
                          <span className="font-bold text-red-500">
                            ↙
                          </span>
                        )}

                        {call.direction === "incoming"
                          ? "Incoming"
                          : call.direction === "outgoing"
                            ? "Outgoing"
                            : "Missed"}
                      </span>

                      <span>·</span>

                      <span>{call.date}</span>

                      {call.duration > 0 && (
                        <>
                          <span>·</span>
                          <span>
                            {formatDuration(call.duration)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Call type and callback button */}
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-gray-500">
                      {call.type === "video" ? (
                        <svg
                          width="21"
                          height="21"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect
                            x="3"
                            y="6"
                            width="13"
                            height="12"
                            rx="2"
                          />
                          <path d="m16 10 5-3v10l-5-3" />
                        </svg>
                      ) : (
                        <svg
                          width="21"
                          height="21"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.92a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69A2 2 0 0 1 22 16.92Z" />
                        </svg>
                      )}
                    </span>

                    <button
                      onClick={() => router.push("/")}
                      aria-label={`Open chats to call ${call.name}`}
                      title="Open chats"
                      className="flex h-10 w-10 items-center justify-center rounded-full text-[#087f70] transition hover:bg-[#e7f7f3]"
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.92a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.69A2 2 0 0 1 22 16.92Z" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
