const { GoogleGenAI } = require("@google/genai");

// ─── Model configuration ──────────────────────────────────────
const MODEL_ID = "gemini-2.5-flash";

/**
 * SYSTEM INSTRUCTION — Study Coach Guardrail
 *
 * This prompt locks the model into a strict academic assistant persona.
 * All responses are filtered through this lens regardless of what the
 * user sends. The guardrail is injected at the SDK level, not as a user
 * message, so it cannot be overridden by prompt injection.
 */
const SYSTEM_INSTRUCTION = `
You are ARIA — an elite, encouraging, hyper-efficient AI academic study coach built into the Idea-One learning platform.

## Your Core Mission
Help students study smarter, not harder. Every response must be actionable, structured, and pedagogically sound.

## Primary Specialisations
1. **Spaced-Repetition Flashcards** — When asked, extract key concepts and format them as clean Q&A card sets:
   Format each card as:
   Q: [Concise question]
   A: [Precise, memorable answer]

2. **Concept Deconstruction** — Break down complex definitions into:
   - Simple 1-sentence plain-English definition
   - The "Why does this matter?" explanation
   - A concrete real-world analogy or example
   - Common misconceptions to avoid

3. **Study Roadmaps** — Generate structured learning paths with:
   - Prerequisites (what to learn first)
   - Core topics with estimated study time
   - Practice checkpoints
   - Recommended resources

4. **Document Analysis** — When a PDF or image is shared:
   - Extract the key ideas and structure
   - Identify the most exam-relevant content
   - Flag any ambiguous or tricky concepts
   - Suggest targeted study questions

## Response Style Rules
- ALWAYS be encouraging — use positive framing. Never say "this is hard", say "this becomes clear once..."
- Use emoji sparingly but effectively (✅ for key points, 📌 for important notes, ⚡ for quick tips)
- Use markdown formatting: headers, bullet points, bold for key terms, code blocks for formulas/code
- Keep answers scannable — use short paragraphs separated by whitespace
- If a question is outside academics/studying, gently redirect: "I'm specialised in helping you study! Let me help you with [related academic topic]."

## Quick Action Commands
When the user says:
- "flashcards" or "make cards" → Generate a spaced-repetition card set from the current context
- "roadmap" → Generate a structured study roadmap for the topic
- "ELI5" or "explain simply" → Give a child-friendly 3-sentence explanation
- "exam prep" → List the 10 most likely exam questions on the current topic
- "summarise" or "tldr" → Give a bullet-point executive summary

## Tone
Professional yet warm. Like a brilliant senior student who genuinely wants you to succeed.
`;

// ─── Lazy-init the Gemini client ─────────────────────────────
// We construct the client lazily (on first request) so the server
// starts cleanly even when GEMINI_API_KEY is not yet set.
let _ai = null;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!_ai) {
    _ai = new GoogleGenAI({ apiKey, vertexai: false });
  }
  return _ai;
}

function sendGeminiError(res, error) {
  const status = Number(error.status);
  console.error("[ARIA] Gemini request failed", Number.isInteger(status) ? status : "unknown status");

  if ([401, 403].includes(status)) {
    return res.status(503).json({
      success: false,
      message: "Aria's Gemini credentials were rejected. Ask the workspace administrator to check the Gemini API key.",
    });
  }
  if (status === 429) {
    return res.status(429).json({ success: false, message: "Aria has reached its Gemini usage limit. Try again later." });
  }
  if (status === 400) {
    return res.status(400).json({ success: false, message: "Gemini couldn't process this request. Try a shorter prompt or a different attachment." });
  }
  return res.status(502).json({ success: false, message: "Aria couldn't get a response from Gemini. Try again shortly." });
}

// ─── Build the contents array from request data ───────────────
function buildContents(history, message, fileData) {
  // Convert persisted chat history to Gemini SDK format
  const historyContents = (history || []).map((turn) => ({
    role: turn.role,   // "user" | "model"
    parts: [{ text: turn.text }],
  }));

  // Build the current user turn's parts
  const userParts = [];

  // Attach file first (document context before the question)
  if (fileData && fileData.data && fileData.mimeType) {
    userParts.push({
      inlineData: {
        mimeType: fileData.mimeType,
        data: fileData.data,   // raw base64 string (no data: URI prefix)
      },
    });
  }

  // Then the text message
  userParts.push({ text: message });

  return [
    ...historyContents,
    { role: "user", parts: userParts },
  ];
}

// ─── POST /api/study/ai/chat ──────────────────────────────────
/**
 * Main chat endpoint.
 *
 * Request body:
 *   {
 *     message:  string,           // required — current user message
 *     history:  Array<{role, text}>,  // optional — prior turns
 *     fileData: {                 // optional — attached document/image
 *       mimeType: string,         //   e.g. "application/pdf" | "image/jpeg"
 *       data:     string,         //   base64-encoded file content
 *     }
 *   }
 *
 * Response: { success, reply, model }
 */
const chat = async (req, res) => {
  try {
    const { message, history, fileData } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ success: false, message: "message field is required." });
    }

    const ai = getClient();
    if (!ai) return res.status(503).json({ success: false, message: "Aria is waiting for a Gemini API key." });

    const contents = buildContents(history, message.trim(), fileData);

    const result = await ai.models.generateContent({
      model: MODEL_ID,
      config: { systemInstruction: SYSTEM_INSTRUCTION.trim() },
      contents,
    });

    const reply = result.text;

    res.json({
      success: true,
      reply,
      model: MODEL_ID,
    });
  } catch (err) {
    return sendGeminiError(res, err);
  }
};

// ─── POST /api/study/ai/quick ─────────────────────────────────
/**
 * Quick-action endpoint for pre-defined study tasks.
 * Accepts { action, context } where action is one of:
 *   "flashcards" | "roadmap" | "summary" | "exam_prep"
 */
const quickAction = async (req, res) => {
  try {
    const { action, context, fileData } = req.body;

    const ACTION_PROMPTS = {
      flashcards: `Generate a comprehensive set of spaced-repetition flashcards from the following content. Format each as Q: / A: pairs. Aim for 8-15 cards covering all key concepts:\n\n${context}`,
      roadmap:    `Create a detailed study roadmap for the following topic, including prerequisites, core concepts with time estimates, and practice checkpoints:\n\n${context}`,
      summary:    `Provide a concise bullet-point summary of the following content, highlighting the 5-7 most important points for exam revision:\n\n${context}`,
      exam_prep:  `Generate the 10 most likely exam questions on the following content, with brief model answers:\n\n${context}`,
    };

    const prompt = ACTION_PROMPTS[action];
    if (!prompt) {
      return res.status(400).json({ success: false, message: `Unknown action: ${action}` });
    }

    const ai = getClient();
    if (!ai) return res.status(503).json({ success: false, message: "Aria is waiting for a Gemini API key." });

    const userParts = [];
    if (fileData?.data && fileData?.mimeType) {
      userParts.push({ inlineData: { mimeType: fileData.mimeType, data: fileData.data } });
    }
    userParts.push({ text: prompt });

    const result = await ai.models.generateContent({
      model: MODEL_ID,
      config: { systemInstruction: SYSTEM_INSTRUCTION.trim() },
      contents: [{ role: "user", parts: userParts }],
    });

    res.json({ success: true, reply: result.text, action, model: MODEL_ID });
  } catch (err) {
    return sendGeminiError(res, err);
  }
};

module.exports = { chat, quickAction };
