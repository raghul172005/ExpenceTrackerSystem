import axios from "axios";
import { getStoredAccessToken, setStoredAccessToken } from "./api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

export const goalApiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

goalApiClient.interceptors.request.use((config) => {
  const token = getStoredAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

goalApiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;
      try {
        const refreshRes = await axios.post(
          `${API_BASE_URL}/auth/refresh-token`,
          {},
          { withCredentials: true }
        );
        const newToken = refreshRes.data?.data?.accessToken;
        if (newToken) {
          setStoredAccessToken(newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return goalApiClient(originalRequest);
        }
      } catch {
        setStoredAccessToken("");
      }
    }

    return Promise.reject(error);
  }
);

export function parseGoalAxiosError(error) {
  const data = error?.response?.data;
  const message =
    data?.message ||
    (error?.request && !error?.response
      ? "Unable to reach the backend server."
      : "Something went wrong. Please try again.");

  const fieldErrors = {};
  if (Array.isArray(data?.errors)) {
    for (const item of data.errors) {
      if (item.field && !fieldErrors[item.field]) {
        fieldErrors[item.field] = item.message;
      }
    }
  }

  return {
    message,
    statusCode: error?.response?.status || 0,
    fieldErrors,
  };
}

export async function fetchGoals(params = {}) {
  const cleanParams = {};
  if (params.status && params.status !== "all") cleanParams.status = params.status;
  if (params.goalType && params.goalType !== "all") {
    cleanParams.goalType = params.goalType;
  }
  if (params.search) cleanParams.search = params.search;
  if (params.sortBy) cleanParams.sortBy = params.sortBy;

  const res = await goalApiClient.get("/goals", { params: cleanParams });
  return res.data?.data;
}

export async function fetchGoalById(id) {
  const res = await goalApiClient.get(`/goals/${id}`);
  return res.data?.data?.goal;
}

export async function fetchGoalStatistics() {
  const res = await goalApiClient.get("/goals/statistics");
  return res.data?.data;
}

export async function createGoalApi(payload) {
  const res = await goalApiClient.post("/goals", payload);
  return res.data?.data?.goal;
}

export async function updateGoalApi(id, payload) {
  const res = await goalApiClient.put(`/goals/${id}`, payload);
  return res.data?.data?.goal;
}

export async function updateGoalStatusApi(id, status) {
  const res = await goalApiClient.patch(`/goals/${id}/status`, { status });
  return res.data?.data?.goal;
}

export async function deleteOrArchiveGoalApi(id, archive = false) {
  const res = await goalApiClient.delete(`/goals/${id}`, {
    params: archive ? { archive: true } : {},
  });
  return res.data?.data;
}

export async function addGoalContributionApi(id, payload) {
  const res = await goalApiClient.post(`/goals/${id}/contributions`, payload);
  return res.data?.data;
}

export async function withdrawGoalSavingsApi(id, payload) {
  const res = await goalApiClient.post(`/goals/${id}/withdrawals`, payload);
  return res.data?.data;
}

export async function fetchGoalHistoryApi(id, params = {}) {
  const cleanParams = {};
  if (params.type && params.type !== "all") cleanParams.type = params.type;
  const res = await goalApiClient.get(`/goals/${id}/history`, {
    params: cleanParams,
  });
  return res.data?.data;
}

export async function fetchGoalTypesApi() {
  const res = await goalApiClient.get("/goals/types");
  return res.data?.data?.goalTypes || [];
}

export async function createGoalTypeApi(name) {
  const res = await goalApiClient.post("/goals/types", { name });
  return res.data?.data?.goalType;
}

export async function updateGoalTypeApi(typeId, name) {
  const res = await goalApiClient.put(`/goals/types/${typeId}`, { name });
  return res.data?.data?.goalType;
}

export async function deleteGoalTypeApi(typeId) {
  const res = await goalApiClient.delete(`/goals/types/${typeId}`);
  return res.data?.data;
}
