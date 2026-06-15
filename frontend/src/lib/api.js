import axios from "axios";

/**
 * Central Axios instance for all Study Environment API calls.
 * Base URL reads from the Vite env var VITE_API_URL, defaulting
 * to localhost:5000/api so dev works out of the box.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 10_000,
});

// ─── Response interceptor ────────────────────────────────────
// Unwrap { success, data } envelope so callers get data directly.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      "An unexpected error occurred";
    return Promise.reject(new Error(message));
  }
);

// ─── Named resource clients ──────────────────────────────────
export const kanbanApi = {
  getBoards:   ()             => api.get("/study/kanban"),
  getBoard:    (id)           => api.get(`/study/kanban/${id}`),
  createBoard: (data)         => api.post("/study/kanban", data),
  updateBoard: (id, data)     => api.patch(`/study/kanban/${id}`, data),
  deleteBoard: (id)           => api.delete(`/study/kanban/${id}`),
  addTask:     (boardId, data)            => api.post(`/study/kanban/${boardId}/tasks`, data),
  updateTask:  (boardId, taskId, data)    => api.patch(`/study/kanban/${boardId}/tasks/${taskId}`, data),
  deleteTask:  (boardId, taskId)          => api.delete(`/study/kanban/${boardId}/tasks/${taskId}`),
};

export const timeblockApi = {
  getBlocks:    (date)    => api.get("/study/timeblocks", { params: date ? { date } : {} }),
  createBlock:  (data)    => api.post("/study/timeblocks", data),
  updateBlock:  (id, data)=> api.patch(`/study/timeblocks/${id}`, data),
  toggleBlock:  (id)      => api.patch(`/study/timeblocks/${id}/toggle`),
  deleteBlock:  (id)      => api.delete(`/study/timeblocks/${id}`),
};

export const eisenhowerApi = {
  getTasks:    (params)    => api.get("/study/eisenhower", { params }),
  createTask:  (data)      => api.post("/study/eisenhower", data),
  updateTask:  (id, data)  => api.patch(`/study/eisenhower/${id}`, data),
  toggleTask:  (id)        => api.patch(`/study/eisenhower/${id}/toggle`),
  deleteTask:  (id)        => api.delete(`/study/eisenhower/${id}`),
};

export const diaryApi = {
  getEntries:    (params)        => api.get("/study/diary", { params }),
  saveByDate:    (date, data)    => api.put(`/study/diary/date/${date}`, data),
  getByDate:     (date)          => api.get(`/study/diary/date/${date}`),
  deleteEntry:   (id)            => api.delete(`/study/diary/${id}`),
};

export default api;
