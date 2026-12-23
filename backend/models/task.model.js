import mongoose from "mongoose";

export const STATUSES = ["todo", "in-progress", "done"];
// Ordered low to high: sorting by priority relies on the position in this list.
export const PRIORITIES = ["low", "medium", "high"];

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    status: { type: String, enum: STATUSES, default: "todo" },
    priority: { type: String, enum: PRIORITIES, default: "medium" },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, versionKey: false }
);

taskSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model("Task", taskSchema);
