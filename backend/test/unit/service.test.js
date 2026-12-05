import { describe, expect, test, vi, beforeEach } from "vitest";
import * as filesService from "../../src/services/files.service.js";
import * as authService from "../../src/services/auth.service.js";
import * as storageService from "../../src/services/storage.service.js";

vi.mock("../../src/db.js", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../../src/services/auth.service.js", () => ({
  getMe: vi.fn(),
}));

vi.mock("../../src/services/storage.service.js", () => ({
  deleteFile: vi.fn(),
  getUrl: vi.fn(),
}));

import { db } from "../../src/db.js";

describe("filesService.addFiles (Upload Flow)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("saves a file record to the database", async () => {
    authService.getMe.mockResolvedValue({
      storage_used_bytes: 0,
      storage_quota_bytes: 10000,
    });

    db.insert.mockReturnValue({
      values: vi.fn().mockResolvedValue([]),
    });

    db.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          orderBy: vi.fn().mockResolvedValue([
            {
              uuid: "uuid-1234",
              name: "image1.avif",
              mime_type: "image/avif",
              size_bytes: 1024,
              is_starred: false,
              created_at: new Date(),
              updated_at: new Date(),
              storage_key: "uuid-1234",
            },
          ]),
        }),
      }),
    });

    storageService.getUrl.mockResolvedValue("https://signed.url/image1.avif");

    const result = await filesService.addFiles(1, [
      {
        originalname: "image1.avif",
        key: "uuid-1234",
        mimetype: "image/avif",
        size: 1024,
      },
    ]);

    expect(db.insert).toHaveBeenCalled();
    expect(result).toBeDefined();
    expect(result[0].name).toBe("image1.avif");
  });
});
