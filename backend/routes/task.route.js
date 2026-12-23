import { Router } from "express";
import {
  createTask,
  deleteTask,
  getStats,
  getTask,
  listTasks,
  updateTask,
} from "../controllers/task.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createTaskSchema,
  listTasksSchema,
  taskIdSchema,
  updateTaskSchema,
} from "../validators/schemas.js";

const router = Router();

router.use(requireAuth);

router.get("/", validate(listTasksSchema, "query"), listTasks);
router.post("/", validate(createTaskSchema), createTask);
router.get("/stats", getStats);

router
  .route("/:id")
  .all(validate(taskIdSchema, "params"))
  .get(getTask)
  .patch(validate(updateTaskSchema), updateTask)
  .delete(deleteTask);

export default router;
