import http from "k6/http";
import { check } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:8000";

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    checks: ["rate==1"],
  },
};

export default function () {
  const login = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: "alice@example.com", password: "password123" }),
    { headers: { "Content-Type": "application/json" } },
  );
  check(login, { "login status is 200": (res) => res.status === 200 });

  const token = login.json("token");
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  const files = http.get(`${BASE_URL}/api/files`, authHeaders);
  check(files, { "files status is 200": (res) => res.status === 200 });

  const upload = http.post(
    `${BASE_URL}/api/files`,
    { files: http.file("Milk, bread, coffee", "list.txt", "text/plain") },
    authHeaders,
  );
  check(upload, { "upload status is 201": (res) => res.status === 201 });
}
