
import { Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";

import User from "../models/User";
import generateToken from "../utils/generateToken";

const googleClient = new OAuth2Client(
  process.env.AUTH_GOOGLE_ID
);

type OAuthProvider = "google" | "github";

interface OAuthRequestBody {
  provider: OAuthProvider;
  idToken?: string;
  accessToken?: string;
}

const getUniqueUsername = async (
  baseUsername: string
): Promise<string> => {
  const cleaned = baseUsername
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 18);

  const base = cleaned.length >= 3 ? cleaned : "connectxuser";

  let username = base;
  let counter = 1;

  while (await User.exists({ username })) {
    username = `${base}${counter}`;
    counter++;
  }

  return username;
};

export const authenticateOAuthUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const internalSecret = process.env.OAUTH_INTERNAL_SECRET;

    if (!internalSecret) {
      res.status(500).json({
        success: false,
        message: "Authentication configuration error.",
      });
      return;
    }

    const suppliedSecret = req.headers["x-oauth-internal-secret"];

    if (
      typeof suppliedSecret !== "string" ||
      suppliedSecret.length !== internalSecret.length ||
      suppliedSecret !== internalSecret
    ) {
      res.status(401).json({
        success: false,
        message: "Unauthorized authentication request.",
      });
      return;
    }

    const { provider, idToken, accessToken } =
      req.body as OAuthRequestBody;

    if (provider !== "google" && provider !== "github") {
      res.status(400).json({
        success: false,
        message: "Unsupported authentication provider.",
      });
      return;
    }

    let providerId = "";
    let email = "";
    let username = "";
    let avatar = "";

    // Verify Google identity.
    if (provider === "google") {
      if (!idToken) {
        res.status(400).json({
          success: false,
          message: "Google identity token is missing.",
        });
        return;
      }

      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.AUTH_GOOGLE_ID,
      });

      const payload = ticket.getPayload();

      if (
        !payload ||
        !payload.sub ||
        !payload.email ||
        payload.email_verified !== true
      ) {
        res.status(401).json({
          success: false,
          message: "Google account could not be verified.",
        });
        return;
      }

      providerId = payload.sub;
      email = payload.email.toLowerCase().trim();
      username = payload.name || email.split("@")[0];
      avatar = payload.picture || "";
    }

    // Verify GitHub identity and primary verified email.
    if (provider === "github") {
      if (!accessToken) {
        res.status(400).json({
          success: false,
          message: "GitHub access token is missing.",
        });
        return;
      }

      const githubResponse = await fetch(
        "https://api.github.com/user",
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
          },
        }
      );

      if (!githubResponse.ok) {
        res.status(401).json({
          success: false,
          message: "GitHub identity verification failed.",
        });
        return;
      }

      const githubUser = await githubResponse.json() as {
        id: number;
        login: string;
        name: string | null;
        avatar_url: string;
      };

      const emailsResponse = await fetch(
        "https://api.github.com/user/emails",
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
          },
        }
      );

      if (!emailsResponse.ok) {
        res.status(401).json({
          success: false,
          message: "Unable to verify GitHub email.",
        });
        return;
      }

      const githubEmails = await emailsResponse.json() as Array<{
        email: string;
        primary: boolean;
        verified: boolean;
      }>;

      const primaryEmail = githubEmails.find(
        (item) => item.primary && item.verified
      );

      if (!primaryEmail) {
        res.status(403).json({
          success: false,
          message:
            "Please verify your primary GitHub email before continuing.",
        });
        return;
      }

      providerId = String(githubUser.id);
      email = primaryEmail.email.toLowerCase().trim();
      username = githubUser.name || githubUser.login;
      avatar = githubUser.avatar_url || "";
    }

    const providerField =
      provider === "google" ? "googleId" : "githubId";

    // First, look for an account already connected to this provider.
    let user = await User.findOne({
      [providerField]: providerId,
    });

    if (!user) {
      // Find an existing ConnectX account with the verified email.
      user = await User.findOne({ email });

      if (user) {
        // Do not overwrite a different provider identity.
        const existingProviderId = user.get(providerField);

        if (
          existingProviderId &&
          existingProviderId !== providerId
        ) {
          res.status(409).json({
            success: false,
            message:
              "This email is already linked to a different provider account. Contact support.",
          });
          return;
        }

        // Link the verified provider to the existing account.
        user.set(providerField, providerId);

        if (!user.authProviders.includes(provider)) {
          user.authProviders.push(provider);
        }

        if (!user.avatar && avatar) {
          user.avatar = avatar;
        }

        await user.save();
      } else {
        // Create a new account if no matching email exists.
        const uniqueUsername = await getUniqueUsername(username);

        user = await User.create({
          username: uniqueUsername,
          email,
          avatar,
          authProviders: [provider],
          [providerField]: providerId,
          phoneVerified: false,
        });
      }
    } else {
      if (!user.authProviders.includes(provider)) {
        user.authProviders.push(provider);
      }

      if (!user.avatar && avatar) {
        user.avatar = avatar;
      }

      await user.save();
    }

    // Generate the existing ConnectX JWT.
    const token = generateToken(user._id.toString());

    res.status(200).json({
      success: true,
      message: "Authentication successful.",
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email || "",
        avatar: user.avatar,
        isOnline: user.isOnline,
        lastSeen: user.lastSeen,
      },
    });
  } catch (error) {
    console.error("OAuth authentication error:", error);

    res.status(500).json({
      success: false,
      message: "Authentication failed. Please try again.",
    });
  }
};
