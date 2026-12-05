import { expect, test, vi } from "vitest";

import { getNote } from "./example/database.js";

vi.mock("./example/database.js", () => ({
  getNote: vi.fn(),
}));

test("getNote is replaced with a mock", () => {
  getNote.mockReturnValue({ id: 1, text: "Buy milk" });

  const note = getNote(1);

  expect(note.text).toBe("Buy milk");
  expect(getNote).toHaveBeenCalledWith(1);
});
