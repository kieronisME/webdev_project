import { rateLimit } from "express-rate-limit";

export const dropboxRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.DROPBOX_RATE_LIMIT) || 5,
  message: { error: "Too much dropboxing. Please try again later." },
  // Tells the client how many requests it has left, in the RateLimit headers
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
