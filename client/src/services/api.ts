
import axios from "axios";

const API = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the login token to every API request.
API.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("connectx_token");

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      } else {
        console.warn(
          "ConnectX authentication token not found. Please log in again."
        );
      }
    }

    // Allow the browser/Axios to set the correct multipart boundary
    // when uploading images or videos using FormData.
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

// Handle API errors.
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
