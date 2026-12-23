import { useCallback, useEffect, useState } from "react";
import api, { clearToken, errorMessage, getToken, saveToken } from "./api";
import AuthPage from "./pages/AuthPage";
import TasksPage from "./pages/TasksPage";

function App() {
  const [user, setUser] = useState(null);
  const [restoring, setRestoring] = useState(() => Boolean(getToken()));
  const [restoreError, setRestoreError] = useState("");

  const signOut = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  useEffect(() => {
    if (!restoring) return;
    api
      .get("/auth/me")
      .then(({ data }) => setUser(data.user))
      .catch((error) => {
        // Only a rejected token ends the session; a network failure can be retried.
        if (error.response?.status === 401) clearToken();
        else setRestoreError(errorMessage(error));
      })
      .finally(() => setRestoring(false));
  }, [restoring]);

  const signIn = ({ token, user }) => {
    saveToken(token);
    setUser(user);
  };

  const retry = () => {
    setRestoreError("");
    setRestoring(true);
  };

  if (user) return <TasksPage user={user} onSignOut={signOut} />;
  if (restoring) {
    return <p className="grid min-h-dvh place-items-center text-muted">Loading your tasks…</p>;
  }
  if (restoreError) {
    return (
      <div className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center">
        <p role="alert">{restoreError}</p>
        <button className="btn-primary" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }
  return <AuthPage onSignIn={signIn} />;
}

export default App;
