import axios from "axios";

const API_BASE_URL =
  process.env.NODE_ENV === "production"
    ? "https://connectx-backend-t9fc.onrender.com/api"
    : "http://localhost:5000/api";

const API = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

API.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("connectx_token");

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    if (
      typeof FormData !== "undefined" &&
      config.data instanceof FormData
    ) {
      delete config.headers["Content-Type"];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error(
        "Authentication failed. The server rejected the JWT token."
      );
    }

    return Promise.reject(error);
  }
);

export default API;