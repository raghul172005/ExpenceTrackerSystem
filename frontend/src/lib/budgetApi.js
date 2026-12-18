import axios from "axios";
import { getStoredAccessToken, setStoredAccessToken } from "./api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

export const budgetApiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

budgetApiClient.interceptors.request.use((config) => {
  const token = getStoredAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

budgetApiClient.interceptors.response.use(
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
          return budgetApiClient(originalRequest);
        }
      } catch {
        setStoredAccessToken("");
      }
    }

    return Promise.reject(error);
  }
);

export function parseBudgetAxiosError(error) {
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

export async function fetchBudgets(params = {}) {
  const cleanParams = {};
  if (params.type && params.type !== "all") cleanParams.type = params.type;
  if (params.period && params.period !== "all") {
    cleanParams.period = params.period;
  }
  if (params.status && params.status !== "all") {
    cleanParams.status = params.status;
  }
  if (params.history) cleanParams.history = "true";
  if (params.search) cleanParams.search = params.search;

  const res = await budgetApiClient.get("/budgets", { params: cleanParams });
  return res.data?.data;
}

export async function fetchBudgetStatistics() {
  const res = await budgetApiClient.get("/budgets/statistics");
  return res.data?.data;
}

export async function fetchCategoryBreakdown() {
  const res = await budgetApiClient.get("/budgets/category-breakdown");
  return res.data?.data?.breakdown || [];
}

export async function fetchMonthlyComparison() {
  const res = await budgetApiClient.get("/budgets/monthly-comparison");
  return res.data?.data?.comparison || [];
}

export async function createBudgetApi(payload) {
  const res = await budgetApiClient.post("/budgets", payload);
  return res.data?.data?.budget;
}

export async function updateBudgetApi(id, payload) {
  const res = await budgetApiClient.put(`/budgets/${id}`, payload);
  return res.data?.data?.budget;
}

export async function updateBudgetStatusApi(id, status) {
  const res = await budgetApiClient.patch(`/budgets/${id}/status`, { status });
  return res.data?.data?.budget;
}

export async function deleteOrArchiveBudgetApi(id, archive = false) {
  const res = await budgetApiClient.delete(`/budgets/${id}`, {
    params: archive ? { archive: true } : {},
  });
  return res.data?.data;
}

export async function markBudgetAlertReadApi(alertId) {
  const res = await budgetApiClient.patch(`/budgets/alerts/${alertId}/read`);
  return res.data?.data?.alert;
}

export async function fetchBudgetCategoriesApi() {
  const res = await budgetApiClient.get("/budgets/categories");
  return res.data?.data?.categories || [];
}

export async function createBudgetCategoryApi(name) {
  const res = await budgetApiClient.post("/budgets/categories", { name });
  return res.data?.data?.category;
}

export async function updateBudgetCategoryApi(categoryId, name) {
  const res = await budgetApiClient.put(`/budgets/categories/${categoryId}`, {
    name,
  });
  return res.data?.data?.category;
}

export async function deleteBudgetCategoryApi(categoryId) {
  const res = await budgetApiClient.delete(`/budgets/categories/${categoryId}`);
  return res.data?.data;
}
