import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../lib/errors";
import { verifyAccessToken } from "../lib/jwt";
import { prisma } from "../lib/prisma";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: "customer" | "admin";
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new HttpError(401, "Authentication required.", "UNAUTHORIZED");
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    throw new HttpError(401, "Authentication required.", "UNAUTHORIZED");
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    throw new HttpError(401, "Session expired or invalid token.", "TOKEN_INVALID");
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      role: true,
      blocked: true
    }
  });

  if (!user) {
    throw new HttpError(401, "Account not found.", "UNAUTHORIZED");
  }
  if (user.blocked) {
    throw new HttpError(403, "Your account has been suspended. Contact support.", "ACCOUNT_BLOCKED");
  }

  req.user = {
    id: user.id,
    name: user.name,
    email: user.email ?? "",
    mobile: user.mobile ?? "",
    role: user.role
  };
  next();
}
