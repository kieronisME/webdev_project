import { defineConfig } from "vitest/config";

process.env.DB_NAME = "dropbox_test";

export default defineConfig({
  test: {
    globalSetup: "./test/setup.js",

    fileParallelism: false,
  },
});
