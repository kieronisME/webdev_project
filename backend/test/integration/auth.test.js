import { describe, expect, test, vi } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

// Mock the database
vi.mock("../../src/db.js", () => ({
  db: { select: vi.fn(), insert: vi.fn(), update: vi.fn() },
}));

import { db } from "../../src/db.js";

describe("POST /api/auth/login", () => {
  test("returns 401 if user does not exist", async () => {
    db.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "wrong@example.com", password: "password123" });

    expect(res.status).toBe(401);
  });
});
