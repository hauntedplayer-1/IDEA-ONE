const mongoose = require("mongoose");

/**
 * DiaryEntry — one entry per calendar day.
 *
 * `content` stores raw Markdown text; the frontend renders it
 * via react-markdown so users get full formatting support.
 *
 * `mood` is a simple emoji key for mood-tracking at a glance.
 */
const diaryEntrySchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    date: {
      type: Date,
      required: true,
    },
    title: {
      type: String,
      trim: true,
      default: "",
    },
    content: {
      type: String,   // raw Markdown
      default: "",
    },
    mood: {
      type: String,
      enum: ["😊", "😐", "😔", "🤩", "😤", "😴", "🤒"],
      default: "😊",
    },
    tags: [{ type: String, trim: true }],
    wordCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Auto-calculate word count before every save
diaryEntrySchema.pre("save", function (next) {
  if (this.isModified("content")) {
    this.wordCount = this.content
      ? this.content.trim().split(/\s+/).filter(Boolean).length
      : 0;
  }
  next();
});

diaryEntrySchema.index({ userId: 1, date: 1 }, { unique: true });
diaryEntrySchema.index({ date: -1 });  // newest first

module.exports = mongoose.model("DiaryEntry", diaryEntrySchema);
