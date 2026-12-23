import { useState } from "react";
import { FaTrash } from "react-icons/fa6";
import { MdModeEditOutline, MdOutlineDone } from "react-icons/md";
import { PRIORITIES, STATUSES } from "../constants";

const PRIORITY_STYLE = {
  high: { color: "text-high", bars: 3 },
  medium: { color: "text-medium", bars: 2 },
  low: { color: "text-muted", bars: 1 },
};

function Priority({ value }) {
  const { color, bars } = PRIORITY_STYLE[value];
  const { label } = PRIORITIES.find((priority) => priority.value === value);
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${color}`}>
      <svg viewBox="0 0 14 12" className="h-3 w-3.5" fill="currentColor" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={i * 5}
            y={8 - i * 4}
            width="3.5"
            height={4 + i * 4}
            rx="1"
            opacity={i < bars ? 1 : 0.25}
          />
        ))}
      </svg>
      {label}
      <span className="sr-only"> priority</span>
    </span>
  );
}

function TaskItem({ task, onUpdate, onEdit, onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const done = task.status === "done";

  return (
    <li className="flex gap-3 px-4 py-4 sm:px-5">
      <button
        type="button"
        onClick={() => onUpdate(task, { status: done ? "todo" : "done" })}
        aria-label={done ? `Mark "${task.title}" as to do` : `Mark "${task.title}" as done`}
        className="group -m-2 grid size-10 shrink-0 place-items-center rounded-lg"
      >
        <span
          className={`grid size-6 place-items-center rounded-full border-2 transition-colors ${
            done
              ? "border-accent bg-accent text-on-accent"
              : "border-control text-transparent group-hover:border-accent"
          }`}
        >
          <MdOutlineDone aria-hidden="true" />
        </span>
      </button>

      <div className="min-w-0 flex-1">
        <p className={`font-medium wrap-anywhere ${done ? "text-muted line-through" : ""}`}>
          {task.title}
        </p>
        {task.description && (
          <p className="mt-1 text-sm whitespace-pre-line text-muted wrap-anywhere">
            {task.description}
          </p>
        )}

        <div className="mt-2 flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1">
          {confirming ? (
            <>
              <span className="text-sm font-medium">Delete this task?</span>
              <span className="flex gap-1">
                <button
                  type="button"
                  autoFocus
                  className="btn text-high hover:bg-danger-soft"
                  onClick={() => onDelete(task)}
                >
                  Delete
                </button>
                <button type="button" className="btn-quiet" onClick={() => setConfirming(false)}>
                  Keep
                </button>
              </span>
            </>
          ) : (
            <>
              <Priority value={task.priority} />
              <select
                aria-label={`Status of "${task.title}"`}
                value={task.status}
                onChange={(event) => onUpdate(task, { status: event.target.value })}
                className="min-h-9 rounded-lg border border-line bg-surface px-2 text-sm"
              >
                {STATUSES.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <span className="ml-auto flex">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Edit "${task.title}"`}
                  onClick={() => onEdit(task)}
                >
                  <MdModeEditOutline size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-btn hover:bg-danger-soft hover:text-high"
                  aria-label={`Delete "${task.title}"`}
                  onClick={() => setConfirming(true)}
                >
                  <FaTrash size={14} aria-hidden="true" />
                </button>
              </span>
            </>
          )}
        </div>
      </div>
    </li>
  );
}

export default TaskItem;
