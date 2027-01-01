
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      authorization: {
        params: {
          scope: "openid email profile",
        },
      },
    }),

    GitHub({
      authorization: {
        params: {
          scope: "read:user user:email",
        },
      },
    }),
  ],

  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/login",
  },

  callbacks: {
    async jwt({ token, account }) {
      // Exchange the provider identity for a ConnectX JWT
      // immediately after Google or GitHub authentication.
      if (account) {
        const backendUrl =
          process.env.BACKEND_API_URL ||
          "http://localhost:5000/api";

        const internalSecret =
          process.env.OAUTH_INTERNAL_SECRET;

        if (!internalSecret) {
          throw new Error(
            "OAUTH_INTERNAL_SECRET is not configured."
          );
        }

        let body: {
          provider: string;
          idToken?: string;
          accessToken?: string;
        };

        if (account.provider === "google") {
          if (!account.id_token) {
            throw new Error("Google identity token is missing.");
          }

          body = {
            provider: "google",
            idToken: account.id_token,
          };
        } else if (account.provider === "github") {
          if (!account.access_token) {
            throw new Error("GitHub access token is missing.");
          }

          body = {
            provider: "github",
            accessToken: account.access_token,
          };
        } else {
          throw new Error("Unsupported authentication provider.");
        }

        const response = await fetch(
          `${backendUrl}/auth/oauth`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-oauth-internal-secret": internalSecret,
            },
            body: JSON.stringify(body),
            cache: "no-store",
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success || !result.token) {
          throw new Error(
            result.message || "ConnectX authentication failed."
          );
        }

        // Store only the ConnectX token and profile in Auth.js JWT.
        // Provider access tokens are not exposed to the browser.
        token.connectxToken = result.token;
        token.connectxUser = result.user;
      }

      return token;
    },

    async session({ session, token }) {
      return {
        ...session,
        connectxToken: token.connectxToken,
        connectxUser: token.connectxUser,
      } as typeof session;
    },
  },
});
