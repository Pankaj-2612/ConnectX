
import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

interface AuthTokenPayload extends JwtPayload {
  userId: string;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
  };
}

const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authRequest = req as AuthenticatedRequest;

    // Read the Authorization header.
    const authorization = req.headers.authorization;

    if (!authorization) {
      console.log("AUTH ERROR: Authorization header is missing.");

      return res.status(401).json({
        success: false,
        message: "Authorization token is missing.",
      });
    }

    // Expected format: Bearer TOKEN
    const parts = authorization.split(" ");

    if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer") {
      console.log("AUTH ERROR: Invalid Authorization header format.");

      return res.status(401).json({
        success: false,
        message: "Invalid authorization format.",
      });
    }

    const token = parts[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token is missing.",
      });
    }

    // Get JWT secret.
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      console.error("AUTH ERROR: JWT_SECRET is not configured.");

      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error.",
      });
    }

    // Verify token.
    const decoded = jwt.verify(token, secret) as AuthTokenPayload;

    if (!decoded.userId) {
      console.log("AUTH ERROR: Token does not contain userId.");

      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    // Attach authenticated user to request.
    authRequest.user = {
      userId: decoded.userId,
    };

    next();
  } catch (error: any) {
    console.error("JWT VERIFICATION ERROR:", error.message);

    return res.status(401).json({
      success: false,
      message:
        error.name === "TokenExpiredError"
          ? "Your login session has expired. Please log in again."
          : "Invalid authentication token.",
    });
  }
};

export default authMiddleware;
