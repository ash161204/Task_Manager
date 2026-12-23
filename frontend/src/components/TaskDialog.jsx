import { useEffect, useRef, useState } from "react";
import { errorMessage } from "../api";
import { PRIORITIES, STATUSES } from "../constants";

function Choice({ legend, name, options, defaultValue }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="grid grid-cols-3 gap-2">
        {options.map(({ value, label }) => (
          <label
            key={value}
            className="grid min-h-10 cursor-pointer place-items-center rounded-lg border border-control px-2 text-center text-sm has-checked:border-accent has-checked:bg-accent-soft has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              value={value}
              defaultChecked={value === defaultValue}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// Creates a task when `task` is empty, otherwise edits it.
function TaskDialog({ task, onSave, onClose }) {
  const dialog = useRef(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await onSave(body);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="task-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-surface p-6 text-ink shadow-xl backdrop:bg-black/50"
    >
      <h2 id="task-dialog-title" className="text-xl font-semibold tracking-tight">
        {task ? "Edit task" : "New task"}
      </h2>
      <form onSubmit={submit} className="mt-5 grid gap-5">
        <label className="grid gap-1.5 text-sm font-medium">
          Title
          <input
            className="field"
            name="title"
            defaultValue={task?.title}
            placeholder="What needs to be done?"
            required
            maxLength={120}
            autoFocus
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Description (optional)
          <textarea
            className="field resize-y"
            name="description"
            rows={3}
            defaultValue={task?.description}
            maxLength={1000}
          />
        </label>
        <Choice
          legend="Priority"
          name="priority"
          options={PRIORITIES}
          defaultValue={task?.priority ?? "medium"}
        />
        <Choice
          legend="Status"
          name="status"
          options={STATUSES}
          defaultValue={task?.status ?? "todo"}
        />

        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-high">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" className="btn-quiet" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={busy}>
            {task ? "Save changes" : "Add task"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default TaskDialog;
