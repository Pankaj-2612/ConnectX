
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import API from "@/services/api";

interface StatusUser {
  _id?: string;
  id?: string;
  username?: string;
  avatar?: string;
}

interface StatusItem {
  id: string;
  type: "text" | "image" | "video";
  content: string;
  background?: string;
  createdAt: Date;
  user?: StatusUser;
  isMine?: boolean;
  viewed?: boolean;
}

interface StatusGroup {
  user: StatusUser;
  statuses: StatusItem[];
}

interface ApiStatus {
  _id: string;
  content: string;
  statusType: "text" | "image" | "video";
  background?: string;
  createdAt: string;
  user?: StatusUser | string;
  viewedBy?: Array<{
    user: string | StatusUser;
    viewedAt?: string;
  }>;
}

const backgrounds = [
  "bg-[#075E54]",
  "bg-[#6B4EFF]",
  "bg-[#D97706]",
  "bg-[#2563EB]",
  "bg-[#BE185D]",
];

const STATUS_DURATION = 5000;

const getUserId = (user?: StatusUser | string) => {
  if (!user) return "";
  if (typeof user === "string") return user;
  return user._id || user.id || "";
};

const getStatusItem = (
  status: ApiStatus,
  isMine = false,
  currentUserId = ""
): StatusItem => ({
  id: status._id,
  type: status.statusType,
  content: status.content,
  background: status.background || "bg-[#075E54]",
  createdAt: new Date(status.createdAt),
  user:
    typeof status.user === "object" && status.user
      ? status.user
      : undefined,
  isMine,
  viewed: isMine
    ? false
    : (status.viewedBy || []).some(
        (viewer) => getUserId(viewer.user) === currentUserId
      ),
});

interface ProfileAvatarProps {
  src?: string;
  name: string;
  sizeClassName: string;
  textClassName?: string;
}

function ProfileAvatar({
  src,
  name,
  sizeClassName,
  textClassName = "text-lg",
}: ProfileAvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [src]);

  const initial = name.trim().charAt(0).toUpperCase() || "U";

  return (
    <div
      className={`flex ${sizeClassName} shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#DDF3F0] font-semibold text-[#087F73] ${textClassName}`}
    >
      {src && !imageFailed ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initial
      )}
    </div>
  );
}

export default function UpdatesPage() {
  const router = useRouter();
  const { user } = useAuth();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const username = user?.username || "User";
  const avatar = user?.avatar;
  const currentUserId = getUserId(user as StatusUser | undefined);

  const [myStatuses, setMyStatuses] = useState<StatusItem[]>([]);
  const [contactGroups, setContactGroups] = useState<StatusGroup[]>([]);

  const [textStatus, setTextStatus] = useState("");
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [selectedBackground, setSelectedBackground] = useState(backgrounds[0]);

  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [activeGroup, setActiveGroup] = useState<StatusGroup | null>(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [sharingText, setSharingText] = useState(false);
  const [error, setError] = useState("");

  const recentGroups = contactGroups.filter((group) =>
    group.statuses.some((status) => !status.viewed)
  );

  const viewedGroups = contactGroups.filter(
    (group) =>
      group.statuses.length > 0 &&
      group.statuses.every((status) => status.viewed)
  );

  const loadStatuses = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [myResponse, recentResponse] = await Promise.all([
        API.get("/status/me"),
        API.get("/status/recent"),
      ]);

      const myData: ApiStatus[] = myResponse.data?.data || [];
      const recentData: ApiStatus[] = recentResponse.data?.data || [];

      setMyStatuses(
        myData.map((status) =>
          getStatusItem(status, true, currentUserId)
        )
      );

      const grouped = new Map<string, StatusGroup>();

      recentData.forEach((status) => {
        const statusUser =
          typeof status.user === "object" && status.user
            ? status.user
            : undefined;

        const id = getUserId(status.user);

        if (!id) return;

        if (!grouped.has(id)) {
          grouped.set(id, {
            user: statusUser || {},
            statuses: [],
          });
        }

        grouped.get(id)!.statuses.push(
          getStatusItem(status, false, currentUserId)
        );
      });

      setContactGroups(Array.from(grouped.values()));
    } catch (err) {
      console.error("Failed to load statuses:", err);
      setError("Unable to load status updates. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    if (user) {
      loadStatuses();
    }
  }, [user, loadStatuses]);

  const activeStatuses = activeGroup
    ? activeGroup.statuses
    : myStatuses;

  const activeStatus =
    previewIndex !== null
      ? activeStatuses[previewIndex] || null
      : null;

  const activeUsername = activeGroup
    ? activeGroup.user.username || "Contact"
    : username;

  const activeAvatar = activeGroup
    ? activeGroup.user.avatar
    : avatar;

  useEffect(() => {
    if (previewIndex === null || !activeStatuses.length) return;

    const timer = window.setTimeout(() => {
      setPreviewIndex((current) => {
        if (current === null) return null;

        return current < activeStatuses.length - 1
          ? current + 1
          : null;
      });
    }, STATUS_DURATION);

    return () => window.clearTimeout(timer);
  }, [previewIndex, activeStatuses.length]);

  useEffect(() => {
    if (!activeGroup || !activeStatus || activeStatus.viewed) return;

    const statusId = activeStatus.id;
    const contactId = getUserId(activeGroup.user);

    const markViewed = async () => {
      try {
        await API.patch(`/status/${statusId}/view`);

        setContactGroups((previous) =>
          previous.map((group) => {
            if (getUserId(group.user) !== contactId) {
              return group;
            }

            return {
              ...group,
              statuses: group.statuses.map((status) =>
                status.id === statusId
                  ? { ...status, viewed: true }
                  : status
              ),
            };
          })
        );
      } catch (err) {
        console.error("Unable to mark status as viewed:", err);
      }
    };

    markViewed();
  }, [activeGroup, activeStatus?.id, activeStatus?.viewed]);

  const closeViewer = () => {
    setPreviewIndex(null);
    setActiveGroup(null);
  };

  const openMyStatusViewer = () => {
    if (myStatuses.length === 0) {
      setShowTextEditor(true);
      return;
    }

    setActiveGroup(null);
    setPreviewIndex(0);
  };

  const openContactStatusViewer = (group: StatusGroup) => {
    const firstUnseenIndex = group.statuses.findIndex(
      (status) => !status.viewed
    );

    setActiveGroup(group);
    setPreviewIndex(firstUnseenIndex >= 0 ? firstUnseenIndex : 0);
  };

  const nextStatus = () => {
    if (previewIndex === null) return;

    setPreviewIndex(
      previewIndex < activeStatuses.length - 1
        ? previewIndex + 1
        : null
    );
  };

  const previousStatus = () => {
    if (previewIndex === null) return;

    if (previewIndex > 0) {
      setPreviewIndex(previewIndex - 1);
    }
  };

  const handleMediaSelect = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (
      !file.type.startsWith("image/") &&
      !file.type.startsWith("video/")
    ) {
      alert("Please select an image or video.");
      event.target.value = "";
      return;
    }

    try {
      setUploading(true);
      setError("");

      const formData = new FormData();
      formData.append("file", file);

      const response = await API.post("/status/upload", formData);

      const savedStatus: ApiStatus | undefined = response.data?.data;

      if (!savedStatus?._id) {
        throw new Error("The server did not return the uploaded status.");
      }

      setMyStatuses((previous) => [
        ...previous,
        getStatusItem(savedStatus, true, currentUserId),
      ]);
    } catch (err) {
      console.error("Status upload failed:", err);
      alert("Unable to upload your status. Please try again.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleTextStatus = async () => {
    if (!textStatus.trim() || sharingText) return;

    try {
      setSharingText(true);
      setError("");

      const response = await API.post("/status", {
        content: textStatus.trim(),
        background: selectedBackground,
      });

      const savedStatus: ApiStatus | undefined = response.data?.data;

      if (!savedStatus?._id) {
        throw new Error("The server did not return the created status.");
      }

      setMyStatuses((previous) => [
        ...previous,
        getStatusItem(savedStatus, true, currentUserId),
      ]);

      setTextStatus("");
      setShowTextEditor(false);
    } catch (err) {
      console.error("Text status creation failed:", err);
      alert("Unable to share your status. Please try again.");
    } finally {
      setSharingText(false);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const formatRelativeTime = (date: Date) => {
    const difference = Date.now() - date.getTime();
    const minutes = Math.floor(difference / 60000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} min ago`;

    const hours = Math.floor(minutes / 60);

    if (hours < 24) return `${hours} hr ago`;

    return formatTime(date);
  };

  const getStatusRing = () => {
    if (myStatuses.length === 0) {
      return "#E9EDEF";
    }

    const total = myStatuses.length;
    const segmentAngle = 360 / total;
    const gapAngle = Math.min(16, segmentAngle * 0.25);

    const stops: string[] = [];

    for (let index = 0; index < total; index++) {
      const segmentStart = index * segmentAngle;
      const segmentEnd = (index + 1) * segmentAngle;

      const greenStart = segmentStart + gapAngle / 2;
      const greenEnd = segmentEnd - gapAngle / 2;

      stops.push(`#FFFFFF ${segmentStart}deg ${greenStart}deg`);
      stops.push(`#00A884 ${greenStart}deg ${greenEnd}deg`);
    }

    stops.push(`#FFFFFF ${360 - gapAngle / 2}deg 360deg`);

    return `conic-gradient(from -90deg, ${stops.join(", ")})`;
  };

  const latestStatus =
    myStatuses.length > 0
      ? myStatuses[myStatuses.length - 1]
      : null;

  const renderContactGroup = (
    group: StatusGroup,
    isViewed: boolean
  ) => {
    const contact = group.user;
    const contactName = contact.username || "Contact";
    const lastStatus = group.statuses[group.statuses.length - 1];

    return (
      <button
        key={getUserId(contact)}
        type="button"
        onClick={() => openContactStatusViewer(group)}
        className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-[#F8FAFB]"
      >
        <div
          className={`flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full p-[3px] ${
            isViewed ? "bg-[#D9DEE2]" : "bg-[#00A884]"
          }`}
        >
          <div className="h-full w-full overflow-hidden rounded-full border-2 border-white">
            <ProfileAvatar
              src={contact.avatar}
              name={contactName}
              sizeClassName="h-full w-full"
              textClassName="text-lg"
            />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#111B21]">
            {contactName}
          </p>
          <p className="mt-1 text-xs text-[#667781]">
            {formatRelativeTime(lastStatus.createdAt)}
          </p>
        </div>

        <span className="text-xs text-[#8696A0]">
          {group.statuses.length}{" "}
          {group.statuses.length === 1 ? "update" : "updates"}
        </span>
      </button>
    );
  };

  return (
    <main className="flex h-[100dvh] min-h-0 flex-col bg-[#F0F2F5]">
      <header className="flex h-[65px] shrink-0 items-center gap-4 border-b border-[#E9EDEF] bg-white px-4 md:px-8">
        <button
          type="button"
          onClick={() => router.push("/")}
          aria-label="Back to chats"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#54656F] transition hover:bg-[#F0F2F5]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-5 w-5"
          >
            <path
              d="m15 18-6-6 6-6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div>
          <h1 className="text-lg font-semibold text-[#111B21]">
            Updates
          </h1>
          <p className="text-xs text-[#667781]">
            Share moments with your contacts
          </p>
        </div>

        <button
          type="button"
          onClick={loadStatuses}
          disabled={loading}
          aria-label="Refresh updates"
          title="Refresh updates"
          className="ml-auto flex h-9 w-9 items-center justify-center rounded-full text-[#54656F] transition hover:bg-[#F0F2F5] disabled:opacity-50"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className={`h-5 w-5 ${loading ? "animate-spin" : ""}`}
          >
            <path
              d="M20 7v5h-5M4 17v-5h5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M5.6 9a7 7 0 0 1 12.9-2L20 12M4 12l1.5 5a7 7 0 0 0 12.9-2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[650px] px-4 py-6 md:px-8">
          <section className="rounded-xl bg-white p-4 shadow-sm">
            <h2 className="mb-5 text-sm font-semibold text-[#111B21]">
              Status
            </h2>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={openMyStatusViewer}
                aria-label="Open my statuses"
                className="shrink-0 rounded-full transition hover:opacity-90"
              >
                <div
                  className="flex h-[68px] w-[68px] items-center justify-center rounded-full p-[4px]"
                  style={{ background: getStatusRing() }}
                >
                  <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[2px] border-white bg-[#DDF3F0] text-xl font-semibold text-[#087F73]">
                    {latestStatus?.type === "image" ? (
                      <img
                        src={latestStatus.content}
                        alt="Latest status"
                        className="h-full w-full object-cover"
                      />
                    ) : latestStatus?.type === "video" ? (
                      <video
                        key={latestStatus.id}
                        src={latestStatus.content}
                        muted
                        autoPlay
                        loop
                        playsInline
                        preload="auto"
                        className="h-full w-full object-cover"
                      />
                    ) : latestStatus?.type === "text" ? (
                      <div
                        className={`flex h-full w-full items-center justify-center overflow-hidden px-1 ${
                          latestStatus.background || "bg-[#075E54]"
                        }`}
                      >
                        <p className="line-clamp-4 break-words text-center text-[8px] font-semibold leading-tight text-white">
                          {latestStatus.content}
                        </p>
                      </div>
                    ) : (
                      <ProfileAvatar
                        src={avatar}
                        name={username}
                        sizeClassName="h-full w-full"
                        textClassName="text-xl"
                      />
                    )}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={openMyStatusViewer}
                className="min-w-0 flex-1 text-left"
              >
                <p className="truncate text-sm font-semibold text-[#111B21]">
                  {username} (You)
                </p>

                <p className="mt-1 truncate text-xs text-[#667781]">
                  {latestStatus
                    ? "Tap to view your status"
                    : "Tap to add status update"}
                </p>

                {latestStatus && (
                  <p className="mt-1 truncate text-[11px] text-[#8696A0]">
                    Last update: {formatTime(latestStatus.createdAt)}
                  </p>
                )}
              </button>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTextEditor(true)}
                  aria-label="Create text status"
                  title="Text status"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F0F2F5] text-[#54656F] transition hover:bg-[#E5E9EC]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                  >
                    <path
                      d="M4 6h16M12 6v12M8 18h8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  aria-label="Add photo or video"
                  title="Photo or video status"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#00A884] text-white transition hover:bg-[#008F72] disabled:cursor-wait disabled:opacity-60"
                >
                  {uploading ? (
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="h-5 w-5"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <circle cx="8.5" cy="10" r="1.5" />
                      <path
                        d="m21 15-5-5L5 19"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleMediaSelect}
                  className="hidden"
                />
              </div>
            </div>
          </section>

          <section className="mt-5 rounded-xl bg-white p-4 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-[#111B21]">
              Recent updates
            </h2>

            {error && (
              <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
                {error}
              </div>
            )}

            {loading ? (
              <div className="flex flex-col items-center py-10">
                <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#DDF3F0] border-t-[#00A884]" />
                <p className="mt-3 text-xs text-[#667781]">
                  Loading updates...
                </p>
              </div>
            ) : recentGroups.length > 0 ? (
              <div className="divide-y divide-[#F0F2F5]">
                {recentGroups.map((group) =>
                  renderContactGroup(group, false)
                )}
              </div>
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm font-medium text-[#111B21]">
                  No recent updates
                </p>
                <p className="mt-1 text-xs text-[#667781]">
                  You're all caught up!
                </p>
              </div>
            )}
          </section>

          {!loading && viewedGroups.length > 0 && (
            <section className="mt-5 rounded-xl bg-white p-4 shadow-sm">
              <h2 className="mb-4 text-sm font-semibold text-[#667781]">
                Viewed updates
              </h2>

              <div className="divide-y divide-[#F0F2F5]">
                {viewedGroups.map((group) =>
                  renderContactGroup(group, true)
                )}
              </div>
            </section>
          )}

          <p className="mt-5 text-center text-[11px] text-[#8696A0]">
            Status updates disappear after 24 hours.
          </p>
        </div>
      </div>

      {showTextEditor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-[420px] overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E9EDEF] px-5 py-4">
              <h2 className="text-base font-semibold text-[#111B21]">
                Text status
              </h2>

              <button
                type="button"
                onClick={() => setShowTextEditor(false)}
                aria-label="Close editor"
                className="text-2xl leading-none text-[#667781] hover:text-[#111B21]"
              >
                ×
              </button>
            </div>

            <div className={`p-4 ${selectedBackground}`}>
              <textarea
                value={textStatus}
                onChange={(event) => setTextStatus(event.target.value)}
                maxLength={500}
                placeholder="Type a status..."
                autoFocus
                className="h-[220px] w-full resize-none bg-transparent px-2 py-8 text-center text-2xl font-medium text-white outline-none placeholder:text-white/60"
              />

              <p className="text-right text-xs text-white/70">
                {textStatus.length}/500
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="flex items-center gap-2">
                {backgrounds.map((background) => (
                  <button
                    key={background}
                    type="button"
                    onClick={() => setSelectedBackground(background)}
                    aria-label="Select background"
                    className={`h-7 w-7 rounded-full ${background} ${
                      selectedBackground === background
                        ? "ring-2 ring-[#00A884] ring-offset-2"
                        : ""
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                disabled={!textStatus.trim() || sharingText}
                onClick={handleTextStatus}
                className="rounded-full bg-[#00A884] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#008F72] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {sharingText ? "Sharing..." : "Share"}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeStatus && previewIndex !== null && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black p-2 sm:p-3">
          <div className="relative flex h-full max-h-[850px] w-full max-w-[460px] flex-col overflow-hidden rounded-xl bg-[#111B21]">
            <div className="absolute left-0 right-0 top-0 z-20 flex gap-1 px-3 pt-3">
              {activeStatuses.map((status, index) => (
                <div
                  key={status.id}
                  className="h-[3px] min-w-0 flex-1 overflow-hidden rounded-full bg-white/30"
                >
                  <div
                    key={`${status.id}-${previewIndex}`}
                    className={`h-full rounded-full ${
                      index < previewIndex
                        ? "w-full bg-white"
                        : index === previewIndex
                          ? "status-progress bg-white"
                          : "w-0"
                    }`}
                  />
                </div>
              ))}
            </div>

            <div className="absolute left-0 right-0 top-4 z-30 flex items-center justify-between px-4 pt-3">
              <div className="flex items-center gap-3 text-white">
                <ProfileAvatar
                  src={activeAvatar}
                  name={activeUsername}
                  sizeClassName="h-9 w-9"
                  textClassName="text-sm"
                />

                <div>
                  <p className="text-sm font-semibold">
                    {activeUsername}
                    {!activeGroup && " (You)"}
                  </p>
                  <p className="text-xs text-white/70">
                    {formatTime(activeStatus.createdAt)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeViewer}
                aria-label="Close status viewer"
                className="flex h-9 w-9 items-center justify-center rounded-full text-2xl text-white transition hover:bg-white/10"
              >
                ×
              </button>
            </div>

            <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
              {activeStatus.type === "image" ? (
                <img
                  src={activeStatus.content}
                  alt={`${activeUsername}'s status`}
                  className="h-full w-full object-contain"
                />
              ) : activeStatus.type === "video" ? (
                <video
                  key={activeStatus.id}
                  src={activeStatus.content}
                  controls
                  autoPlay
                  playsInline
                  className="h-full w-full object-contain"
                />
              ) : (
                <div
                  className={`flex h-full w-full items-center justify-center px-8 ${
                    activeStatus.background || "bg-[#075E54]"
                  }`}
                >
                  <p className="break-words text-center text-3xl font-semibold text-white">
                    {activeStatus.content}
                  </p>
                </div>
              )}

              <div className="pointer-events-none absolute inset-0 z-10 flex">
                <button
                  type="button"
                  onClick={previousStatus}
                  aria-label="Previous status"
                  className="pointer-events-auto h-full w-1/2 cursor-pointer"
                />

                <button
                  type="button"
                  onClick={nextStatus}
                  aria-label="Next status"
                  className="pointer-events-auto h-full w-1/2 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .status-progress {
          width: 0%;
          animation: fillStatusProgress 5s linear forwards;
        }

        @keyframes fillStatusProgress {
          from {
            width: 0%;
          }
          to {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .status-progress {
            animation-duration: 5s;
          }
        }
      `}</style>
    </main>
  );
}
