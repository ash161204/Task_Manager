import Task, { PRIORITIES, STATUSES } from "../models/task.model.js";
import { ApiError } from "../middleware/error.js";

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  priority: { priorityRank: -1, createdAt: -1, _id: -1 },
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Every lookup includes the owner. Another user's task gives the same 404 as a
// missing one, so ids cannot be probed.
const ownedTask = (req) => ({ _id: req.valid.params.id, user: req.user._id });

export const listTasks = async (req, res) => {
  const { status, priority, search, sort, page, limit } = req.valid.query;

  const filter = { user: req.user._id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  const [tasks, total] = await Promise.all([
    Task.aggregate([
      { $match: filter },
      { $addFields: { priorityRank: { $indexOfArray: [PRIORITIES, "$priority"] } } },
      { $sort: SORTS[sort] },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      { $project: { priorityRank: 0 } },
    ]),
    Task.countDocuments(filter),
  ]);

  res.json({
    tasks,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
};

export const getStats = async (req, res) => {
  const groups = await Task.aggregate([
    { $match: { user: req.user._id } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const { _id, count } of groups) counts[_id] = count;
  const total = groups.reduce((sum, { count }) => sum + count, 0);
  res.json({ total, ...counts });
};

export const createTask = async (req, res) => {
  const task = await Task.create({ ...req.valid.body, user: req.user._id });
  res.status(201).json(task);
};

export const getTask = async (req, res) => {
  const task = await Task.findOne(ownedTask(req));
  if (!task) throw new ApiError(404, "Task not found");
  res.json(task);
};

export const updateTask = async (req, res) => {
  const task = await Task.findOneAndUpdate(ownedTask(req), req.valid.body, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!task) throw new ApiError(404, "Task not found");
  res.json(task);
};

export const deleteTask = async (req, res) => {
  const task = await Task.findOneAndDelete(ownedTask(req));
  if (!task) throw new ApiError(404, "Task not found");
  res.status(204).end();
};
