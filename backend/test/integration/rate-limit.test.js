import { beforeEach, describe, expect, test, vi } from "vitest";

vi.hoisted(() => {
  process.env.DROPBOX_RATE_LIMIT = "3";
});

import request from "supertest";
import app from "../../src/app.js";
import { resetDatabase } from "../helpers/database.js";

beforeEach(() => {
  resetDatabase();
});

describe("rate limiting POST /api/auth/login", () => {
  test("blocks the fourth login attempt in a minute", async () => {
    for (let i = 0; i < 3; i++) {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "wrong@example.com", password: "wrong" });
      
      expect(res.status).toBe(401);
    }

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "wrong@example.com", password: "wrong" });

    expect(res.status).toBe(429);
    expect(res.body).toEqual({
      error: "Too much dropboxing. Please try again later.",
    });
  });
});