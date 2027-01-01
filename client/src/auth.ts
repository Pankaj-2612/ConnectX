
import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import GitHubProvider from "next-auth/providers/github";

const BACKEND_API_URL = process.env.BACKEND_API_URL;
const OAUTH_INTERNAL_SECRET = process.env.OAUTH_INTERNAL_SECRET;

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
      authorization: {
        params: {
          scope: "openid email profile",
        },
      },
    }),

    GitHubProvider({
      clientId: process.env.AUTH_GITHUB_ID!,
      clientSecret: process.env.AUTH_GITHUB_SECRET!,
      authorization: {
        params: {
          scope: "read:user user:email",
        },
      },
    }),
  ],

  session: {
    strategy: "jwt" as const,
  },

  callbacks: {
    async jwt({ token, account }: any) {
      if (account) {
        try {
          let requestBody: Record<string, string>;

          if (account.provider === "google") {
            if (!account.id_token) {
              throw new Error("Google identity token is missing.");
            }

            requestBody = {
              provider: "google",
              idToken: account.id_token,
            };
          } else if (account.provider === "github") {
            if (!account.access_token) {
              throw new Error("GitHub access token is missing.");
            }

            requestBody = {
              provider: "github",
              accessToken: account.access_token,
            };
          } else {
            throw new Error("Unsupported authentication provider.");
          }

          if (!BACKEND_API_URL) {
            throw new Error("BACKEND_API_URL is not configured.");
          }

          const response = await fetch(
            `${BACKEND_API_URL}/auth/oauth`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-oauth-internal-secret":
                  OAUTH_INTERNAL_SECRET || "",
              },
              body: JSON.stringify(requestBody),
            }
          );

          if (!response.ok) {
            const errorText = await response.text();

            throw new Error(
              `Backend OAuth failed: ${response.status} ${errorText}`
            );
          }

          const data = await response.json();

          token.connectxToken = data.token;
          token.connectxUser = data.user;
        } catch (error) {
          console.error("ConnectX OAuth exchange failed:", error);
          throw error;
        }
      }

      return token;
    },

    async session({ session, token }: any) {
      session.connectxToken = token.connectxToken;
      session.connectxUser = token.connectxUser;

      return session;
    },
  },

  pages: {
    signIn: "/login",
  },
};

export default NextAuth;
