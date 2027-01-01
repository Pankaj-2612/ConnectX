
"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { Message } from "./MessageList";
import API from "@/services/api";
import socket from "@/services/socket";

interface MessageBubbleProps {
  message: Message;
  onEdit?: (messageId: string, content: string) => void | Promise<void>;
  onDeleteForMe?: (messageId: string) => void | Promise<void>;
  onDeleteForEveryone?: (messageId: string) => void | Promise<void>;
}

export default function MessageBubble({
  message,
  onEdit,
  onDeleteForMe,
  onDeleteForEveryone,
}: MessageBubbleProps) {
  const isMine = message.sender === "me";
  const messageType = message.messageType || "text";

  const [showMenu, setShowMenu] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(message.text);
  const [currentText, setCurrentText] = useState(message.text);
  const [isEdited, setIsEdited] = useState(message.isEdited || false);
  const [isDeleted, setIsDeleted] = useState(
    message.isDeletedForEveryone || false
  );
  const [hidden, setHidden] = useState(false);
  const [loading, setLoading] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  // Close message menu when clicking outside.
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setShowMenu(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    setCurrentText(message.text);
    setEditedText(message.text);
    setIsEdited(message.isEdited || false);
    setIsDeleted(message.isDeletedForEveryone || false);
  }, [message]);

  // Listen for real-time message edits and deletions.
  useEffect(() => {
    const handleMessageEdited = (data: {
      message?: {
        _id?: string;
        id?: string;
        content?: string;
        isEdited?: boolean;
      };
      messageId?: string;
      content?: string;
    }) => {
      const updated = data.message;
      const updatedId = updated?._id || updated?.id || data.messageId;

      if (updatedId !== message.id) return;

      const newContent = updated?.content || data.content;

      if (newContent !== undefined) {
        setCurrentText(newContent);
        setEditedText(newContent);
      }

      setIsEdited(true);
    };

    const handleMessageDeleted = (data: {
      messageId: string;
      content?: string;
      isDeletedForEveryone?: boolean;
    }) => {
      if (data.messageId !== message.id) return;

      setIsDeleted(true);
      setCurrentText(data.content || "This message was deleted");
      setIsEditing(false);
      setShowMenu(false);
    };

    socket.on("messageEdited", handleMessageEdited);
    socket.on("messageDeletedForEveryone", handleMessageDeleted);

    return () => {
      socket.off("messageEdited", handleMessageEdited);
      socket.off("messageDeletedForEveryone", handleMessageDeleted);
    };
  }, [message.id]);

  const handleEdit = async () => {
    const content = editedText.trim();

    if (!content || loading) return;

    if (content === currentText) {
      setIsEditing(false);
      return;
    }

    try {
      setLoading(true);

      if (onEdit) {
        await onEdit(message.id, content);
      } else {
        await API.patch(`/messages/${message.id}/edit`, { content });
      }

      setCurrentText(content);
      setEditedText(content);
      setIsEdited(true);
      setIsEditing(false);
      setShowMenu(false);
    } catch (error) {
      console.error("Message edit failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleEdit();
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setEditedText(currentText);
      setIsEditing(false);
    }
  };

  // Delete for everyone without a confirmation popup.
  const handleDeleteForEveryone = async () => {
    if (loading) return;

    try {
      setLoading(true);

      if (onDeleteForEveryone) {
        await onDeleteForEveryone(message.id);
      } else {
        await API.delete(`/messages/${message.id}`);
      }

      setCurrentText("This message was deleted");
      setIsDeleted(true);
      setIsEditing(false);
      setShowMenu(false);
    } catch (error) {
      console.error("Message deletion failed:", error);
    } finally {
      setLoading(false);
    }
  };

  // Delete for me without a confirmation popup.
  const handleDeleteForMe = async () => {
    if (loading) return;

    try {
      setLoading(true);

      if (onDeleteForMe) {
        await onDeleteForMe(message.id);
      } else {
        await API.delete(`/messages/${message.id}/me`);
      }

      setHidden(true);
      setShowMenu(false);
    } catch (error) {
      console.error("Message deletion failed:", error);
    } finally {
      setLoading(false);
    }
  };

  if (hidden) return null;

  return (
    <div
      className={`group mb-5 flex w-full ${
        isMine ? "justify-end" : "justify-start"
      }`}
    >
      <div
        ref={menuRef}
        className={`relative max-w-[70%] min-w-[100px] overflow-visible rounded-2xl px-4 py-3 shadow-sm ${
          isMine
            ? "rounded-br-sm bg-[#DDF7F1] text-gray-800"
            : "rounded-bl-sm border border-gray-100 bg-white text-gray-800"
        }`}
      >
        {!isDeleted && (
          <button
            type="button"
            onClick={() => setShowMenu((previous) => !previous)}
            disabled={loading}
            className="absolute right-2 top-1 z-10 rounded px-2 text-gray-400 opacity-0 hover:bg-black/5 hover:text-gray-700 group-hover:opacity-100"
            aria-label="Message options"
          >
            ⋮
          </button>
        )}

        {showMenu && !isDeleted && (
          <div className="absolute right-2 top-8 z-20 min-w-[170px] overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
            {isMine && messageType === "text" && (
              <button
                type="button"
                onClick={() => {
                  setEditedText(currentText);
                  setIsEditing(true);
                  setShowMenu(false);
                }}
                className="block w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100"
              >
                Edit message
              </button>
            )}

            {isMine && (
              <button
                type="button"
                onClick={handleDeleteForEveryone}
                disabled={loading}
                className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-100 disabled:opacity-50"
              >
                Delete for everyone
              </button>
            )}

            <button
              type="button"
              onClick={handleDeleteForMe}
              disabled={loading}
              className="block w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50"
            >
              Delete for me
            </button>
          </div>
        )}

        {isEditing ? (
          <div className="min-w-[220px]">
            <textarea
              value={editedText}
              onChange={(event) => setEditedText(event.target.value)}
              onKeyDown={handleEditKeyDown}
              disabled={loading}
              className="w-full resize-none rounded-lg border border-gray-300 bg-white p-2 text-sm outline-none focus:border-[#12B8A6] disabled:opacity-50"
              rows={3}
              autoFocus
            />

            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] text-gray-400">
                Enter to save · Shift + Enter for new line
              </span>

              <div className="flex shrink-0 justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditedText(currentText);
                    setIsEditing(false);
                  }}
                  disabled={loading}
                  className="rounded px-3 py-1 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleEdit}
                  disabled={loading || !editedText.trim()}
                  className="rounded bg-[#12B8A6] px-3 py-1 text-xs text-white hover:bg-[#0e9f90] disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {isDeleted ? (
              <p className="whitespace-pre-wrap break-words text-sm italic text-gray-500">
                This message was deleted
              </p>
            ) : messageType === "image" ? (
              <img
                src={currentText}
                alt="Shared image"
                className="max-h-[350px] max-w-full rounded-lg object-contain"
                loading="lazy"
              />
            ) : messageType === "video" ? (
              <video
                src={currentText}
                controls
                preload="metadata"
                className="max-h-[350px] max-w-full rounded-lg"
              >
                Your browser does not support video playback.
              </video>
            ) : (
              <p className="whitespace-pre-wrap break-words text-sm">
                {currentText}
              </p>
            )}

            {/* Timestamp and read receipts */}
            <div className="mt-1 flex items-center justify-end gap-1">
              {isEdited && !isDeleted && (
                <span className="mr-1 text-[10px] text-gray-400">
                  edited
                </span>
              )}

              <span className="text-[10px] text-gray-400">
                {message.time}
              </span>

              {isMine && !isDeleted && (
                <span
                  className={`text-xs ${
                    message.isSeen
                      ? "text-blue-500"
                      : "text-gray-400"
                  }`}
                  title={message.isSeen ? "Read" : "Sent"}
                >
                  {message.isSeen ? "✓✓" : "✓"}
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
