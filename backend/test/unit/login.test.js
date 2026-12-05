import { describe, expect, test, vi, beforeEach } from "vitest";
import bcrypt from "bcryptjs";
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

describe("authService.login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("throws an error if the user does not exist", async () => {
    db.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]), 
      }),
    });

    await expect(
      authService.login({
        email: "wrong@example.com",
        password: "password123",
      })
    ).rejects.toThrow(new HttpError(401, "Email or password is incorrect"));
  });

  test("throws an error if the password is wrong", async () => {
    const mockHash = await bcrypt.hash("password123", 10);
    
    db.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([
          {
            id: 1,
            uuid: "test-uuid",
            email: "alice@example.com",
            password_hash: mockHash,
          },
        ]),
      }),
    });

    await expect(
      authService.login({
        email: "alice@example.com",
        password: "wrongpassword",
      })
    ).rejects.toThrow(new HttpError(401, "Email or password is incorrect"));
  });

  test("returns user details on successful login", async () => {

    const mockHash = await bcrypt.hash("password123", 10);

    db.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([
          {
            id: 1,
            uuid: "test-uuid",
            first_name: "Alice",
            last_name: "Smith",
            email: "alice@example.com",
            password_hash: mockHash,
          },
        ]),
      }),
    });

    const result = await authService.login({
      email: "alice@example.com",
      password: "password123",
    });

    expect(result).toEqual({
      id: "test-uuid",
      first_name: "Alice",
      last_name: "Smith",
      email: "alice@example.com",
    });
  });
});