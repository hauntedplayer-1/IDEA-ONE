/** Shared payload builders — keys match backend Mongoose schemas exactly. */

const EISENHOWER_QUADRANTS = ["q1", "q2", "q3", "q4"];
const PRIORITIES = ["low", "medium", "high"];
const TIME_CATEGORIES = ["study", "break", "exercise", "meal", "social", "other"];
const DIARY_MOODS = ["😊", "😐", "😔", "🤩", "😤", "😴", "🤒"];

export function normalizeTime(value) {
  if (!value) return "";
  return String(value).slice(0, 5);
}

export function buildEisenhowerTaskPayload({ title, description, quadrant }) {
  const trimmedTitle = title?.trim();
  if (!trimmedTitle) {
    throw new Error("Task title is required");
  }
  if (!EISENHOWER_QUADRANTS.includes(quadrant)) {
    throw new Error("Invalid Eisenhower quadrant");
  }

  return {
    title: trimmedTitle,
    description: description?.trim() || "",
    quadrant,
  };
}

export function buildKanbanTaskPayload({ title, description, priority, columnId }) {
  const trimmedTitle = title?.trim();
  if (!trimmedTitle) {
    throw new Error("Task title is required");
  }
  if (!columnId) {
    throw new Error("Column is required");
  }

  return {
    columnId,
    title: trimmedTitle,
    description: description?.trim() || "",
    priority: PRIORITIES.includes(priority) ? priority : "medium",
  };
}

export function buildKanbanBoardPayload({ title, description }) {
  const trimmedTitle = title?.trim();
  if (!trimmedTitle) {
    throw new Error("Board title is required");
  }

  return {
    title: trimmedTitle,
    description: description?.trim() || "",
  };
}

export function buildDiaryPayload({ title, content, mood, tags }) {
  const parsedTags = Array.isArray(tags)
    ? tags.map((tag) => String(tag).trim()).filter(Boolean)
    : String(tags || "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

  return {
    title: title?.trim() || "",
    content: content ?? "",
    mood: DIARY_MOODS.includes(mood) ? mood : "😊",
    tags: parsedTags,
  };
}

export function buildTimeBlockPayload({
  title,
  description,
  startTime,
  endTime,
  category,
  color,
  date,
}) {
  const trimmedTitle = title?.trim();
  if (!trimmedTitle) {
    throw new Error("Time block title is required");
  }
  if (!date) {
    throw new Error("Date is required");
  }

  const normalizedStart = normalizeTime(startTime);
  const normalizedEnd = normalizeTime(endTime);

  if (!/^\d{2}:\d{2}$/.test(normalizedStart) || !/^\d{2}:\d{2}$/.test(normalizedEnd)) {
    throw new Error("Start and end times must be in HH:MM format");
  }

  return {
    date,
    title: trimmedTitle,
    description: description?.trim() || "",
    startTime: normalizedStart,
    endTime: normalizedEnd,
    category: TIME_CATEGORIES.includes(category) ? category : "study",
    color: color || "#7c6af7",
  };
}
