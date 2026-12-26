import { defineConfig } from "vitest/config";

process.env.DB_NAME = "dropbox_test";
process.env.DROPBOX_RATE_LIMIT = "1000";
export default defineConfig({
  test: {
    globalSetup: "./test/setup.js",

    fileParallelism: false,
  },
});
