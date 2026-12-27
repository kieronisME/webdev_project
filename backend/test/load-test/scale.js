import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:8000";
const USERS = Number(__ENV.USERS) || 40;

export const options = {
  stages: [
    { duration: "2m", target: USERS },
    { duration: "15m", target: USERS },
    { duration: "2m", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<500"],
    http_req_failed: ["rate<0.01"],
  },
};

export function setup() {
  const login = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: "alice@example.com", password: "password123" }),
    { headers: { "Content-Type": "application/json" } },
  );
  check(login, { "setup login status is 200": (res) => res.status === 200 });
  return { token: login.json("token") };
}

export default function (data) {
  const authHeaders = { headers: { Authorization: `Bearer ${data.token}` } };

  const filesList = http.get(`${BASE_URL}/api/files`, authHeaders);
  check(filesList, { "filesList status is 200": (res) => res.status === 200 });

  sleep(1 + Math.random() * 4);

  if (Math.random() < 0.2) {
    const uniqueName = `list-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`;
    const upload = http.post(
      `${BASE_URL}/api/files`,
      { files: http.file("Milk, bread, coffee", uniqueName, "text/plain") },
      authHeaders,
    );
    check(upload, { "upload status is 201": (res) => res.status === 201 });
    sleep(1 + Math.random() * 2);
  }
}
