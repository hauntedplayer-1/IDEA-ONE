import axios from "axios";
import { supabase } from "./supabase";

/**
 * Central Axios instance for all Study Environment API calls.
 * Base URL reads from the Vite env var VITE_API_URL, defaulting
 * to the live tunnel URL so the demo works out of the box.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 60_000, // Allow the free backend instance to wake before failing a request.
});

async function addAuthHeader(config) {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session) throw new Error("Please sign in again.");
  config.headers.Authorization = `Bearer ${session.access_token}`;
  return config;
}

api.interceptors.request.use(addAuthHeader);

// ─── Response interceptor ────────────────────────────────────
// Unwrap { success, data } envelope so callers get data directly.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    const message =
      data?.message ||
      (data?.errors ? Object.values(data.errors).join("; ") : null) ||
      error.message ||
      "An unexpected error occurred";
    const failure = new Error(message);
    failure.status = error.response?.status;
    return Promise.reject(failure);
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

export const artifactApi = {
  list: (kind) => api.get(`/study/artifacts/${kind}`),
  create: (data) => api.post('/study/artifacts', data),
  update: (id, data, options = {}) => api.patch(`/study/artifacts/${id}`, data, options),
  remove: (id) => api.delete(`/study/artifacts/${id}`),
};

export const diaryApi = {
  getEntries:    (params)        => api.get("/study/diary", { params }),
  saveByDate:    (date, data)    => api.put(`/study/diary/date/${date}`, data),
  getByDate:     (date)          => api.get(`/study/diary/date/${date}`),
  deleteEntry:   (id)            => api.delete(`/study/diary/${id}`),
};

export const metricsApi = {
  getToday:   ()                      => api.get("/metrics/today"),
  getLive:    ()                      => api.get("/metrics/live"),
  getHistory: (days = 7)              => api.get("/metrics/history", { params: { days } }),
  sync:       (data)                  => api.post("/metrics/sync", data),
};

// ─── AI (ARIA Study Coach) ───────────────────────────────────
// Uses a separate axios instance with a longer timeout because
// Gemini 2.5 Flash can take 15–45s on large document analysis.
const aiAxios = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 180_000,   // 90 s — generous for multi-modal PDF analysis
});
aiAxios.interceptors.request.use(addAuthHeader);
aiAxios.interceptors.response.use(
  (r) => r,
  (err) => Promise.reject(new Error(err.response?.data?.message || err.message || "AI request failed"))
);

const sourcePayload = (source) => source?.documentId ? {documentId:source.documentId,pages:source.pages || ''} : {fileData:source};
export const documentApi = {
  upload: (name, fileData) => aiAxios.post('/study/documents', {name, ...fileData}),
  list: () => api.get('/study/documents'),
  open: (id) => aiAxios.get(`/study/documents/${id}/content`, {responseType:'blob'}),
  remove: (id) => api.delete(`/study/documents/${id}`),
};
async function waitForGeneration(initial, {onProgress,signal} = {}) {
  let job=initial;
  for(let n=0;n<600 && ['queued','running'].includes(job.status);n++) {
    if(signal?.aborted) throw new DOMException('Request cancelled','AbortError');
    onProgress?.(job.progress?.message || 'Preparing your study material…');
    await new Promise(resolve=>setTimeout(resolve,1200));
    job=(await aiAxios.get(`/study/ai/jobs/${job.id}`,{signal})).data.data;
  }
  if(job.status==='failed') throw new Error(job.message || 'Generation failed. Retry from recent generations.');
  if(job.status!=='succeeded' || !job.artifact) throw new Error('Generation is still running. Follow it from Recent generations.');
  return {data:{success:true,data:job.artifact}};
}
export const aiApi = {
  /** Check if GEMINI_API_KEY is configured server-side */
  status: ()                  => aiAxios.get("/study/ai/status"),

  /**
   * Send a conversational message.
   * @param {string}         message   — user text
   * @param {Array}          history   — [{role:"user"|"model", text:string}]
   * @param {{ mimeType, data }|null} fileData — base64 file payload
   */
  chat: (message, history = [], fileData = null, options = {}) =>
    aiAxios.post('/study/ai/chat',{message,history,...sourcePayload(fileData),cardMode:options.cardMode || 'formula',generationSource:options.generationSource?.documentId ? sourcePayload(options.generationSource) : null},{signal:options.signal}),

  /**
   * Trigger a pre-built study action.
   * @param {"flashcards"|"roadmap"|"summary"|"exam_prep"} action
   * @param {string} context — text extracted from the document / typed by user
   * @param {{ mimeType, data }|null} fileData
   */
  quickAction: (action, context, fileData = null, options = {}) =>
    aiAxios.post('/study/ai/quick',{action,context,...sourcePayload(fileData)},{signal:options.signal}),
  generateArtifact: async (kind, prompt, fileData, requestId, options = {}) => {
    if(fileData && !fileData.documentId) return aiAxios.post('/study/ai/generate',{kind,prompt,fileData,requestId,cardMode:options.cardMode || 'formula'},{signal:options.signal});
    const response=await aiAxios.post('/study/ai/jobs',{kind,prompt,...sourcePayload(fileData),requestId,cardMode:options.cardMode || 'formula'},{signal:options.signal});
    return waitForGeneration(response.data.data,options);
  },
  jobs: () => aiAxios.get('/study/ai/jobs'),
  followJob: async (id, retry, options = {}) => {
    const response=retry ? await aiAxios.post(`/study/ai/jobs/${id}/retry`,{}, {signal:options.signal}) : await aiAxios.get(`/study/ai/jobs/${id}`,{signal:options.signal});
    return waitForGeneration(response.data.data,options);
  },
};

export default api;
