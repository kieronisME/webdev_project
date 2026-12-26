import http from "k6/http";

const BASE_URL = __ENV.BASE_URL || "http://localhost:8000";

export const options = {
  vus: 1,
  duration: "10s",
};

export default function () {
  http.get(`${BASE_URL}/health`);
}
