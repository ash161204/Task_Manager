import { z } from "zod";
import { PRIORITIES, STATUSES } from "../models/task.model.js";

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  email,
  // bcrypt only reads the first 72 bytes of a password.
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long"),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

const taskFields = {
  title: z.string().trim().min(1, "Title is required").max(120),
  description: z.string().trim().max(1000),
  status: z.enum(STATUSES),
  priority: z.enum(PRIORITIES),
};

export const createTaskSchema = z.object({
  title: taskFields.title,
  description: taskFields.description.optional(),
  status: taskFields.status.optional(),
  priority: taskFields.priority.optional(),
});

export const updateTaskSchema = z
  .object(taskFields)
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Provide at least one field to update");

export const listTasksSchema = z.object({
  status: taskFields.status.optional(),
  priority: taskFields.priority.optional(),
  search: z.string().trim().max(120).optional(),
  sort: z.enum(["newest", "oldest", "priority"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const taskIdSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid task id"),
});
