
"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, ChangeEvent } from "react";
import axios from "axios";
import API from "@/services/api";

interface MessageInputProps {
  conversationId?: string;
  onSendMessage: (message: string) => void;
  onTypingStart?: () => void;
  onTypingStop?: () => void;
}

export default function MessageInput({
  conversationId,
  onSendMessage,
  onTypingStart,
  onTypingStop,
}: MessageInputProps) {
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");

  const imageVideoInputRef = useRef<HTMLInputElement>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const attachmentMenuRef = useRef<HTMLDivElement>(null);

  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  // Close attachment menu when clicking anywhere outside it.
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        attachmentMenuRef.current &&
        !attachmentMenuRef.current.contains(event.target as Node)
      ) {
        setShowAttachmentMenu(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }

      streamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });
    };
  }, []);

  // Start and stop camera.
  useEffect(() => {
    if (!isCameraOpen) return;

    let cancelled = false;

    const startCamera = async () => {
      try {
        setCameraError("");

        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera access is not supported by this browser.");
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (error) {
        console.error("Camera error:", error);

        if (!cancelled) {
          setCameraError(
            error instanceof Error
              ? error.message
              : "Unable to access your camera."
          );
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;

      streamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      streamRef.current = null;
    };
  }, [isCameraOpen]);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    streamRef.current = null;
    setIsCameraOpen(false);
    setCameraError("");
  };

  const handleTyping = (value: string) => {
    setMessage(value);

    if (value.trim()) {
      onTypingStart?.();

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }

      typingTimerRef.current = setTimeout(() => {
        onTypingStop?.();
      }, 1000);
    } else {
      onTypingStop?.();

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }
    }
  };

  const handleSendMessage = () => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage || uploading) return;

    onSendMessage(trimmedMessage);
    setMessage("");
    onTypingStop?.();

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  // Upload an image or video.
  const uploadMedia = async (file: File) => {
    if (!conversationId) {
      alert("Please select a conversation first.");
      return;
    }

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");

    if (!isImage && !isVideo) {
      alert("Please select a valid image or video.");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      alert("File size must not exceed 50 MB.");
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);

      const formData = new FormData();

      formData.append("file", file);
      formData.append("conversationId", conversationId);

      const response = await API.post(
        "/messages/upload",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const percentage = Math.round(
                (progressEvent.loaded * 100) /
                  progressEvent.total
              );

              setUploadProgress(percentage);
            }
          },
        }
      );

      console.log("Media upload successful:", response.data);
    } catch (error: unknown) {
      console.error("Media upload failed:", error);

      if (axios.isAxiosError(error)) {
        console.error("Backend response:", error.response?.data);

        alert(
          error.response?.data?.message ||
            `Upload failed. Status: ${error.response?.status || "unknown"}`
        );
      } else {
        alert("An unexpected error occurred during upload.");
      }
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleMediaUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (file) {
      await uploadMedia(file);
    }

    event.target.value = "";
    setShowAttachmentMenu(false);
  };

  // Capture a photo from the live camera.
  const capturePhoto = () => {
    const video = videoRef.current;

    if (!video || !video.videoWidth || !video.videoHeight) {
      alert("Camera is not ready yet. Please try again.");
      return;
    }

    const canvas = document.createElement("canvas");

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    if (!context) {
      alert("Unable to capture the photo.");
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          alert("Unable to create the photo.");
          return;
        }

        const photoFile = new File(
          [blob],
          `connectx-photo-${Date.now()}.jpg`,
          { type: "image/jpeg" }
        );

        stopCamera();
        await uploadMedia(photoFile);
      },
      "image/jpeg",
      0.92
    );
  };

  const openCamera = () => {
    setShowAttachmentMenu(false);
    setCameraError("");
    setIsCameraOpen(true);
  };

  return (
    <>
      <div className="relative border-t border-gray-200 bg-white px-5 py-4">
        {/* Hidden media inputs */}
        <input
          ref={imageVideoInputRef}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={handleMediaUpload}
        />

        <input
          ref={cameraFallbackInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleMediaUpload}
        />

        <div className="flex items-end gap-3">
          {/* Attachment button and menu */}
          <div
            ref={attachmentMenuRef}
            className="relative shrink-0"
          >
            <button
              type="button"
              onClick={() =>
                setShowAttachmentMenu((previous) => !previous)
              }
              disabled={uploading || !conversationId}
              title="Attach media"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 transition hover:bg-teal-50 hover:text-teal-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.82-2.83l8.49-8.48" />
              </svg>
            </button>

            {showAttachmentMenu && (
              <div className="absolute bottom-14 left-0 z-30 w-56 overflow-hidden rounded-xl border border-gray-100 bg-white py-2 shadow-xl">
                <button
                  type="button"
                  onClick={() =>
                    imageVideoInputRef.current?.click()
                  }
                  className="flex w-full items-center px-4 py-3 text-left text-sm text-gray-700 transition hover:bg-teal-50"
                >
                  <span className="font-medium">
                    Photos &amp; videos
                  </span>
                </button>

                <button
                  type="button"
                  onClick={openCamera}
                  className="flex w-full items-center px-4 py-3 text-left text-sm text-gray-700 transition hover:bg-teal-50"
                >
                  <span className="font-medium">Camera</span>
                </button>
              </div>
            )}
          </div>

          {/* Message input */}
          <div className="min-w-0 flex-1">
            <textarea
              value={message}
              onChange={(event) => handleTyping(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              rows={1}
              disabled={uploading}
              className="max-h-32 min-h-11 w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-teal-500 focus:bg-white disabled:opacity-50"
            />

            {uploading && (
              <div className="mt-2">
                <div className="mb-1 flex justify-between text-xs text-gray-500">
                  <span>Uploading media...</span>
                  <span>{uploadProgress}%</span>
                </div>

                <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-teal-500 transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Send button */}
          <button
            type="button"
            onClick={handleSendMessage}
            disabled={!message.trim() || uploading}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
            title="Send message"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m22 2-7 20-4-9-9-4Z" />
              <path d="M22 2 11 13" />
            </svg>
          </button>
        </div>
      </div>

      {/* Camera interface */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h2 className="text-base font-semibold text-gray-800">
                Camera
              </h2>

              <button
                type="button"
                onClick={stopCamera}
                className="flex h-9 w-9 items-center justify-center rounded-full text-xl text-gray-500 transition hover:bg-gray-100"
                aria-label="Close camera"
              >
                ×
              </button>
            </div>

            <div className="relative flex min-h-64 items-center justify-center bg-black">
              {cameraError ? (
                <div className="px-6 py-10 text-center text-white">
                  <p className="mb-3 text-sm">{cameraError}</p>

                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      cameraFallbackInputRef.current?.click();
                    }}
                    className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
                  >
                    Open device camera
                  </button>
                </div>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="max-h-[65vh] w-full object-contain"
                />
              )}
            </div>

            {!cameraError && (
              <div className="flex justify-center bg-white px-5 py-5">
                <button
                  type="button"
                  onClick={capturePhoto}
                  disabled={uploading}
                  className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-gray-300 bg-white transition hover:border-teal-500 disabled:opacity-50"
                  title="Capture photo"
                >
                  <span className="h-11 w-11 rounded-full bg-teal-600" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
