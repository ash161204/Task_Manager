import { useEffect, useState } from "react";
import { MdAdd } from "react-icons/md";
import api, { errorMessage } from "../api";
import Logo from "../components/Logo";
import TaskDialog from "../components/TaskDialog";
import TaskItem from "../components/TaskItem";
import { PRIORITIES, STATUSES } from "../constants";

const TABS = [{ value: "", label: "All" }, ...STATUSES];
const NO_FILTERS = { status: "", priority: "", search: "", sort: "newest", page: 1 };

function TasksPage({ user, onSignOut }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [searchText, setSearchText] = useState("");
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null); // null, "new", or the task being edited
  const [version, setVersion] = useState(0); // bumped to refetch after a change

  const refresh = () => setVersion((current) => current + 1);
  const updateFilters = (changes) => setFilters((current) => ({ ...current, page: 1, ...changes }));

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((current) =>
        current.search === searchText.trim()
          ? current
          : { ...current, search: searchText.trim(), page: 1 }
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    let stale = false;
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));

    Promise.all([api.get("/tasks", { params }), api.get("/tasks/stats")])
      .then(([list, counts]) => {
        if (stale) return;
        const { pages } = list.data.pagination;
        // Deleting the last task on a page leaves it empty; step back.
        if (filters.page > pages) return setFilters((current) => ({ ...current, page: pages }));
        setResult(list.data);
        setStats(counts.data);
        setError("");
      })
      .catch((err) => {
        if (stale) return;
        if (err.response?.status === 401) onSignOut();
        else setError(errorMessage(err));
      });

    return () => {
      stale = true;
    };
  }, [filters, version, onSignOut]);

  const mutate = async (request) => {
    try {
      await request;
      refresh();
    } catch (err) {
      if (err.response?.status === 401) return onSignOut();
      refresh();
      setError(errorMessage(err));
    }
  };

  const updateTask = (task, changes) => mutate(api.patch(`/tasks/${task._id}`, changes));
  const deleteTask = (task) => mutate(api.delete(`/tasks/${task._id}`));

  const saveTask = async (body) => {
    if (dialog === "new") await api.post("/tasks", body);
    else await api.patch(`/tasks/${dialog._id}`, body);
    refresh();
  };

  const clearFilters = () => {
    setSearchText("");
    setFilters(NO_FILTERS);
  };

  const filtered = Boolean(filters.status || filters.priority || filters.search);
  const counts = stats && { "": stats.total, ...stats };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
      <header className="flex items-center justify-between gap-4 py-5">
        <Logo />
        <div className="flex min-w-0 items-center gap-1 text-sm">
          <span className="hidden truncate text-muted sm:block">{user.name}</span>
          <button type="button" className="btn-quiet" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </header>

      <main>
        <div className="mt-4 flex items-end justify-between gap-4 sm:mt-8">
          <h1 className="text-3xl font-semibold tracking-tight">Your tasks</h1>
          <button type="button" className="btn-primary" onClick={() => setDialog("new")}>
            <MdAdd size={20} aria-hidden="true" />
            New task
          </button>
        </div>

        <div className="mt-6 flex gap-5 overflow-x-auto border-b border-line" role="group" aria-label="Filter by status">
          {TABS.map(({ value, label }) => {
            const active = filters.status === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => updateFilters({ status: value })}
                className={`min-h-11 shrink-0 border-b-2 text-sm -outline-offset-2 ${
                  active
                    ? "border-accent font-semibold text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {label} <span className="tabular-nums">{counts?.[value]}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks"
            maxLength={120}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className="field col-span-2 sm:col-span-1"
          />
          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(event) => updateFilters({ priority: event.target.value })}
            className="field"
          >
            <option value="">Any priority</option>
            {PRIORITIES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort tasks"
            value={filters.sort}
            onChange={(event) => updateFilters({ sort: event.target.value })}
            className="field"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="priority">Highest priority</option>
          </select>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center justify-between gap-4 rounded-lg bg-danger-soft px-4 py-2 text-sm text-high"
          >
            {error}
            <button type="button" className="btn text-high" onClick={refresh}>
              Try again
            </button>
          </div>
        )}

        <section className="mt-4 rounded-2xl bg-surface" aria-label="Tasks">
          {!result && !error && <p className="px-5 py-16 text-center text-muted">Loading tasks…</p>}

          {result?.tasks.length === 0 && (
            <div className="grid justify-items-center gap-4 px-5 py-16 text-center">
              <p className="text-muted">
                {filtered ? "No tasks match these filters." : "No tasks yet. Add the first thing on your list."}
              </p>
              {filtered ? (
                <button type="button" className="btn-quiet" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : (
                <button type="button" className="btn-primary" onClick={() => setDialog("new")}>
                  Add a task
                </button>
              )}
            </div>
          )}

          {result?.tasks.length > 0 && (
            <ul className="divide-y divide-line">
              {result.tasks.map((task) => (
                <TaskItem
                  key={task._id}
                  task={task}
                  onUpdate={updateTask}
                  onEdit={setDialog}
                  onDelete={deleteTask}
                />
              ))}
            </ul>
          )}
        </section>

        {result?.pagination.pages > 1 && (
          <nav className="mt-4 flex items-center justify-center gap-3 text-sm" aria-label="Pages">
            <button
              type="button"
              className="btn-quiet"
              disabled={filters.page === 1}
              onClick={() => updateFilters({ page: filters.page - 1 })}
            >
              Previous
            </button>
            <span className="tabular-nums">
              Page {result.pagination.page} of {result.pagination.pages}
            </span>
            <button
              type="button"
              className="btn-quiet"
              disabled={filters.page >= result.pagination.pages}
              onClick={() => updateFilters({ page: filters.page + 1 })}
            >
              Next
            </button>
          </nav>
        )}
      </main>

      {dialog && (
        <TaskDialog
          task={dialog === "new" ? null : dialog}
          onSave={saveTask}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

export default TasksPage;
