
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";

export default function LoginPage() {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleLogin = async (provider: "google" | "github") => {
    setLoading(provider);
    setError("");

    try {
      await signIn(provider, {
        callbackUrl: "/",
      });
    } catch {
      setError("Unable to sign in. Please try again.");
      setLoading(null);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#071923] px-5 py-10 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#102B3A] p-8 shadow-2xl sm:p-10">
        <div className="mb-9 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#12B8A6] text-3xl font-bold">
            C
          </div>

          <h1 className="text-3xl font-bold">Welcome to ConnectX</h1>

          <p className="mt-3 text-sm text-gray-400">
            Connect, chat and stay in touch.
          </p>
        </div>

        <div className="space-y-4">
          <button
            type="button"
            onClick={() => handleLogin("google")}
            disabled={loading !== null}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-5 py-3.5 font-semibold text-gray-800 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading === "google" ? (
              "Connecting to Google..."
            ) : (
              <>
                <svg
                  viewBox="0 0 48 48"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
                    transform="translate(0 4)"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.77 7.18l7.73 6C44.42 37.83 46.98 31.66 46.98 24.55Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.54 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.56 2.56 10.78l7.98-6.19Z"
                    transform="translate(0 0)"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.14 15.9-5.8l-7.73-6c-2.14 1.44-4.87 2.3-8.17 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
                    transform="translate(0 0)"
                  />
                </svg>
                Continue with Google
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleLogin("github")}
            disabled={loading !== null}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-[#071923] px-5 py-3.5 font-semibold text-white transition hover:bg-[#183746] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading === "github" ? (
              "Connecting to GitHub..."
            ) : (
              <>
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.51-1.3-1.24-1.65-1.24-1.65-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 .1.98 2.04 3.26 1.57.1-.72.39-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.06 1.15a10.7 10.7 0 0 1 5.57 0c2.12-1.45 3.06-1.15 3.06-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.62 5.23-5.11 5.51.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
                </svg>
                Continue with GitHub
              </>
            )}
          </button>
        </div>

        {error && (
          <p className="mt-5 rounded-lg bg-red-500/10 p-3 text-center text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="my-7 border-t border-white/10" />

        <p className="text-center text-sm text-gray-400">
          New to ConnectX?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#12B8A6] hover:underline"
          >
            Create an account
          </Link>
        </p>

        <p className="mt-7 text-center text-xs text-gray-500">
          By continuing, you agree to use ConnectX responsibly.
        </p>
      </div>
    </main>
  );
}
