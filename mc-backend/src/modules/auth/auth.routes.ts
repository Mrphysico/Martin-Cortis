import { Router, type Response } from "express";
import { REFRESH_COOKIE_NAME } from "../../lib/constants";
import { env } from "../../lib/env";
import { parseSchema } from "../../lib/validate";
import { authRateLimiter, otpRateLimiter } from "../../middleware/rateLimit";
import { LoginSchema, OtpRequestSchema, OtpVerifySchema, SignupSchema } from "./auth.schemas";
import {
  loginUser,
  logoutSession,
  refreshSession,
  requestOtpChallenge,
  signupUser,
  verifyOtpChallenge
} from "./auth.service";

export const authRouter = Router();

function setRefreshCookie(res: Response, token: string, expiresAt: Date, persistent = true) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: env.COOKIE_SECURE ? "none" : "lax",
    secure: env.COOKIE_SECURE,
    path: "/api/auth",
    ...(persistent ? { expires: expiresAt } : {})
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: env.COOKIE_SECURE ? "none" : "lax",
    secure: env.COOKIE_SECURE,
    path: "/api/auth"
  });
}

authRouter.post("/signup", authRateLimiter, async (req, res) => {
  const input = parseSchema(SignupSchema, req.body);
  const result = await signupUser(input);
  setRefreshCookie(res, result.refreshToken, result.expiresAt, true);
  res.status(201).json({
    user: result.user,
    accessToken: result.accessToken
  });
});

authRouter.post("/login", authRateLimiter, async (req, res) => {
  const input = parseSchema(LoginSchema, req.body);
  const result = await loginUser(input);
  setRefreshCookie(res, result.refreshToken, result.expiresAt, input.rememberMe);
  res.json({
    user: result.user,
    accessToken: result.accessToken
  });
});

authRouter.post("/refresh", async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  try {
    const result = await refreshSession(rawToken);
    setRefreshCookie(res, result.refreshToken, result.expiresAt, true);
    res.json({
      user: result.user,
      accessToken: result.accessToken
    });
  } catch (err) {
    clearRefreshCookie(res);
    throw err;
  }
});

authRouter.post("/logout", async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  await logoutSession(rawToken);
  clearRefreshCookie(res);
  res.json({ ok: true });
});

authRouter.post("/otp/request", otpRateLimiter, async (req, res) => {
  const input = parseSchema(OtpRequestSchema, req.body);
  const result = await requestOtpChallenge(input.identifier);
  res.json(result);
});

authRouter.post("/otp/verify", otpRateLimiter, async (req, res) => {
  const input = parseSchema(OtpVerifySchema, req.body);
  const result = await verifyOtpChallenge(input.identifier, input.code);
  setRefreshCookie(res, result.refreshToken, result.expiresAt, true);
  res.json({
    user: result.user,
    accessToken: result.accessToken
  });
});
