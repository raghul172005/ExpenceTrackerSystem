const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

const TOKEN_STORAGE_KEY = "expenset_access_token";

export function getStoredAccessToken() {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) || "";
}

export function setStoredAccessToken(token) {
  if (typeof window === "undefined") return;
  if (token) {
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

/**
 * Custom error thrown when the backend returns a non-2xx JSON response
 * or when the backend cannot be reached.
 */
export class ApiClientError extends Error {
  constructor(message, statusCode = 500, errors = []) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new ApiClientError(
      "Unable to reach the backend server. Make sure the API is running on port 5000.",
      0
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiClientError(
      payload?.message || "Something went wrong. Please try again.",
      response.status,
      Array.isArray(payload?.errors) ? payload.errors : []
    );
  }

  return payload;
}

/**
 * Checks server and MongoDB status (GET /api/v1/health).
 */
export function checkHealth() {
  return request("/health", { method: "GET", cache: "no-store" });
}

/**
 * Logs in an existing user (POST /api/v1/auth/login).
 */
export function loginUser({ email, password }) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

/**
 * Registers a new user account directly (POST /api/v1/auth/register).
 */
export function registerUser({ fullName, email, password, confirmPassword }) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ fullName, email, password, confirmPassword }),
  });
}

/**
 * Exchanges refresh token cookie for a fresh access token (POST /api/v1/auth/refresh-token).
 */
export function refreshAccessToken() {
  return request("/auth/refresh-token", {
    method: "POST",
  });
}

/**
 * Fetches the authenticated user's profile (GET /api/v1/auth/me).
 */
export function getCurrentUser(accessToken) {
  return request("/auth/me", {
    method: "GET",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

/**
 * Logs out the current user and clears refresh cookie (POST /api/v1/auth/logout).
 */
export function logoutUser() {
  return request("/auth/logout", {
    method: "POST",
  });
}
