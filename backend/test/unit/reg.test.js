import { describe, expect, test, vi, beforeEach } from "vitest";
import * as authService from "../../src/services/auth.service.js";
import { HttpError } from "../../src/utils/httpError.js";

vi.mock("../../src/db.js", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
  },
}));

import { db } from "../../src/db.js";

describe("authService.register", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("throws an error if the email already exists", async () => {
    db.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([{ id: 1 }]),
      }),
    });

    await expect(
      authService.register({
        first_name: "Alice",
        last_name: "Smith",
        email: "test@example.com",
        password: "password123",
      }),
    ).rejects.toThrow(
      new HttpError(409, "An account with that email already exists"),
    );
  });

  test("creates a new user and returns their details", async () => {
    db.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });

    db.insert.mockReturnValue({
      values: vi.fn().mockResolvedValue([]),
    });

    const result = await authService.register({
      first_name: "Alice",
      last_name: "Smith",
      email: "alice@example.com",
      password: "password123",
    });

    expect(result).toEqual({
      id: expect.any(String),
      first_name: "Alice",
      last_name: "Smith",
      email: "alice@example.com",
    });
  });
});
