
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Edit3,
  Eye,
  EyeOff,
  ListTodo,
  LockKeyhole,
  LogOut,
  Mail,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import api from "./api/client";
import "./App.css";

const EMPTY_FORM = {
  title: "",
  description: "",
  priority: "Medium",
  status: "Pending",
  deadline: "",
  category: "General",
  subtasks: [],
};

function App() {
  const [mode, setMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");

  const [token, setToken] = useState(() => localStorage.getItem("token"));

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [taskError, setTaskError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Task filters and sorting
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  // Sorting state
  const [sortBy, setSortBy] = useState("newest");

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [reloadKey, setReloadKey] = useState(0);

  // Task modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");

  // AI loading states
  const [aiDescriptionLoading, setAiDescriptionLoading] = useState(false);
  const [aiSubtasksLoading, setAiSubtasksLoading] = useState(false);

  const isRegister = mode === "register";

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load dashboard statistics
  useEffect(() => {
    if (!token) return;

    let active = true;

    async function loadStats() {
      try {
        const response = await api.get("/dashboard/stats");

        if (!active) return;

        const data =
          response.data?.stats ||
          response.data?.data ||
          response.data;

        setStats(data);
      } catch (error) {
        if (!active) return;

        if (error.response?.status === 401) {
          handleSessionExpired();
        }
      }
    }

    loadStats();

    return () => {
      active = false;
    };
  }, [token]);

  // Load tasks with filters, sorting and pagination
  useEffect(() => {
    if (!token) return;

    let active = true;

    async function loadTasks() {
      setTasksLoading(true);
      setTaskError("");

      try {
        const params = {
          page,
          limit: 10,
          sortBy,
        };

        if (search) {
          params.search = search;
        }

        if (statusFilter) {
          params.status = statusFilter;
        }

        if (priorityFilter) {
          params.priority = priorityFilter;
        }

        if (categoryFilter.trim()) {
          params.category = categoryFilter.trim();
        }

        const response = await api.get("/tasks", { params });

        if (!active) return;

        setTasks(response.data.tasks || []);
        setTotalPages(
          Math.max(1, response.data.totalPages || 1)
        );
      } catch (error) {
        if (!active) return;

        if (error.response?.status === 401) {
          handleSessionExpired();
        } else {
          setTaskError(
            error.response?.data?.message ||
              "Unable to load your tasks."
          );
        }
      } finally {
        if (active) {
          setTasksLoading(false);
        }
      }
    }

    loadTasks();

    return () => {
      active = false;
    };
  }, [
    token,
    page,
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
    sortBy,
    reloadKey,
  ]);

  // Session expiration
  function handleSessionExpired() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
    setTasks([]);
    setStats(null);

    setMessage("Your session has expired. Please sign in again.");
    setMessageType("error");
  }

  // Authentication form
  function handleAuthChange(event) {
    const { name, value } = event.target;

    setAuthForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setMessage("");
    setShowPassword(false);

    setAuthForm({
      name: "",
      email: "",
      password: "",
    });
  }

  // Login and registration
  async function handleAuthSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const endpoint = isRegister
        ? "/auth/register"
        : "/auth/login";

      const payload = isRegister
        ? {
            name: authForm.name.trim(),
            email: authForm.email.trim(),
            password: authForm.password,
          }
        : {
            email: authForm.email.trim(),
            password: authForm.password,
          };

      const response = await api.post(endpoint, payload);

      const receivedToken = response.data.token;

      if (!receivedToken) {
        throw new Error(
          "The server response did not include a token."
        );
      }

      const receivedUser = response.data.user || null;

      localStorage.setItem("token", receivedToken);

      if (receivedUser) {
        localStorage.setItem(
          "user",
          JSON.stringify(receivedUser)
        );
      }

      setToken(receivedToken);
      setUser(receivedUser);

      setMessageType("success");

      setMessage(
        isRegister
          ? "Account created successfully!"
          : "Login successful!"
      );
    } catch (error) {
      const validationErrors = error.response?.data?.errors;

      const errorMessage =
        error.response?.data?.message ||
        (Array.isArray(validationErrors)
          ? validationErrors.map((item) => item.msg).join(", ")
          : null) ||
        error.message ||
        "Something went wrong. Please try again.";

      setMessage(errorMessage);
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  // Logout
  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
    setStats(null);
    setTasks([]);

    setMessage("");
    setTaskError("");

    setAuthForm({
      name: "",
      email: "",
      password: "",
    });

    setMode("login");
  }

  // Create task modal
  function openCreateModal() {
    setEditingTask(null);

    setTaskForm({
      ...EMPTY_FORM,
      subtasks: [],
    });

    setFormError("");
    setAiDescriptionLoading(false);
    setAiSubtasksLoading(false);
    setModalOpen(true);
  }

  // Edit task modal
  function openEditModal(task) {
    setEditingTask(task);

    setTaskForm({
      title: task.title || "",
      description: task.description || "",
      priority: task.priority || "Medium",
      status: task.status || "Pending",

      deadline: task.deadline
        ? new Date(task.deadline).toISOString().slice(0, 10)
        : "",

      category: task.category || "General",

      subtasks: (task.subtasks || []).map((item) => ({
        title: item.title,
        completed: Boolean(item.completed),
      })),
    });

    setFormError("");
    setAiDescriptionLoading(false);
    setAiSubtasksLoading(false);
    setModalOpen(true);
  }

  function updateTaskForm(event) {
    const { name, value } = event.target;

    setTaskForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // AI description generation
  async function generateDescription() {
    const title = taskForm.title.trim();

    if (!title) {
      setFormError(
        "Enter a task title before generating a description."
      );
      return;
    }

    setAiDescriptionLoading(true);
    setFormError("");

    try {
      const response = await api.post(
        "/ai/generate-description",
        { title }
      );

      const description = response.data.description;

      if (
        typeof description !== "string" ||
        !description.trim()
      ) {
        throw new Error(
          "AI did not return a valid description."
        );
      }

      setTaskForm((previous) => ({
        ...previous,
        description: description.trim().slice(0, 2000),
      }));
    } catch (error) {
      if (error.response?.status === 401) {
        handleSessionExpired();
      }

      setFormError(
        error.response?.data?.message ||
          error.message ||
          "Unable to generate a description. Please try again."
      );
    } finally {
      setAiDescriptionLoading(false);
    }
  }

  // AI subtask generation
  async function generateSubtasksWithAI() {
    const title = taskForm.title.trim();

    if (!title) {
      setFormError(
        "Enter a task title before generating subtasks."
      );
      return;
    }

    if (taskForm.subtasks.length >= 50) {
      setFormError(
        "You already have the maximum of 50 subtasks."
      );
      return;
    }

    setAiSubtasksLoading(true);
    setFormError("");

    try {
      const response = await api.post(
        "/ai/generate-subtasks",
        {
          title,
          description: taskForm.description.trim(),
        }
      );

      const generatedSubtasks = response.data.subtasks;

      if (
        !Array.isArray(generatedSubtasks) ||
        generatedSubtasks.length === 0
      ) {
        throw new Error(
          "AI did not return any subtasks."
        );
      }

      const validSubtasks = generatedSubtasks
        .map((item) => {
          const subtaskTitle =
            typeof item === "string"
              ? item
              : item?.title;

          if (typeof subtaskTitle !== "string") {
            return null;
          }

          const cleanedTitle = subtaskTitle.trim();

          if (!cleanedTitle) return null;

          return {
            title: cleanedTitle.slice(0, 150),
            completed: false,
          };
        })
        .filter(Boolean);

      if (validSubtasks.length === 0) {
        throw new Error(
          "AI returned no valid subtask titles."
        );
      }

      setTaskForm((previous) => {
        const remainingSlots = 50 - previous.subtasks.length;

        return {
          ...previous,
          subtasks: [
            ...previous.subtasks,
            ...validSubtasks.slice(0, remainingSlots),
          ],
        };
      });
    } catch (error) {
      if (error.response?.status === 401) {
        handleSessionExpired();
      }

      setFormError(
        error.response?.data?.message ||
          error.message ||
          "Unable to generate subtasks. Please try again."
      );
    } finally {
      setAiSubtasksLoading(false);
    }
  }

  // Add subtask
  function addSubtask() {
    if (taskForm.subtasks.length >= 50) {
      setFormError(
        "You can add a maximum of 50 subtasks."
      );
      return;
    }

    setTaskForm((previous) => ({
      ...previous,
      subtasks: [
        ...previous.subtasks,
        {
          title: "",
          completed: false,
        },
      ],
    }));

    setFormError("");
  }

  // Update subtask
  function updateSubtask(index, field, value) {
    setTaskForm((previous) => ({
      ...previous,
      subtasks: previous.subtasks.map(
        (item, itemIndex) =>
          itemIndex === index
            ? { ...item, [field]: value }
            : item
      ),
    }));
  }

  // Remove subtask
  function removeSubtask(index) {
    setTaskForm((previous) => ({
      ...previous,
      subtasks: previous.subtasks.filter(
        (_, itemIndex) => itemIndex !== index
      ),
    }));
  }

  // Save task
  async function saveTask(event) {
    event.preventDefault();
    setFormError("");

    if (!taskForm.title.trim()) {
      setFormError("Please enter a task title.");
      return;
    }

    const subtasks = taskForm.subtasks
      .filter((item) => item.title.trim())
      .map((item) => ({
        title: item.title.trim(),
        completed: Boolean(item.completed),
      }));

    const payload = {
      title: taskForm.title.trim(),
      description: taskForm.description.trim(),
      priority: taskForm.priority,
      status: taskForm.status,
      deadline: taskForm.deadline || null,
      category: taskForm.category.trim() || "General",
      subtasks,
    };

    setActionLoading(true);

    try {
      if (editingTask) {
        await api.put(
          `/tasks/${editingTask._id}`,
          payload
        );
      } else {
        await api.post("/tasks", payload);
      }

      setModalOpen(false);

      setMessage(
        editingTask
          ? "Task updated successfully."
          : "Task created successfully."
      );

      setMessageType("success");
      setReloadKey((value) => value + 1);
    } catch (error) {
      setFormError(
        error.response?.data?.message ||
          "Unable to save the task. Please try again."
      );
    } finally {
      setActionLoading(false);
    }
  }

  // Delete task
  async function deleteTask(task) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) return;

    setActionLoading(true);

    try {
      await api.delete(`/tasks/${task._id}`);

      setMessage("Task deleted successfully.");
      setMessageType("success");
      setReloadKey((value) => value + 1);
    } catch (error) {
      setTaskError(
        error.response?.data?.message ||
          "Unable to delete this task."
      );
    } finally {
      setActionLoading(false);
    }
  }

  // Update task status
  async function changeTaskStatus(task, nextStatus) {
    try {
      await api.put(`/tasks/${task._id}`, {
        status: nextStatus,
      });

      setMessage("Task status updated.");
      setMessageType("success");
      setReloadKey((value) => value + 1);
    } catch (error) {
      setTaskError(
        error.response?.data?.message ||
          "Unable to update task status."
      );
    }
  }

  // Clear filters and restore default sorting
  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setStatusFilter("");
    setPriorityFilter("");
    setCategoryFilter("");
    setSortBy("newest");
    setPage(1);
  }

  // Authentication screen
  if (!token) {
    return (
      <main className="auth-page">
        <section className="auth-showcase">
          <div className="showcase-content">
            <a className="brand brand-light" href="/">
              <span className="brand-icon">
                <Sparkles size={21} />
              </span>

              <span>
                Sync<span className="brand-accent">SaS</span>
              </span>
            </a>

            <div className="showcase-message">
              <div className="eyebrow light-eyebrow">
                <Sparkles size={15} /> YOUR SMARTER WORKSPACE
              </div>

              <h1>
                Make every task <span>count.</span>
              </h1>

              <p>
                Bring your tasks, priorities, and AI-powered
                productivity into one focused workspace.
              </p>

              <div className="feature-list">
                <div>
                  <CheckCircle2 size={19} />
                  Organize your daily work
                </div>

                <div>
                  <CheckCircle2 size={19} />
                  Track progress effortlessly
                </div>

                <div>
                  <CheckCircle2 size={19} />
                  Let AI help you plan smarter
                </div>
              </div>
            </div>

            <div className="showcase-footer">
              Built for focus. Designed for progress.
            </div>
          </div>

          <div className="decor decor-one"></div>
          <div className="decor decor-two"></div>
        </section>

        <section className="auth-panel">
          <div className="auth-card">
            <div className="mobile-brand">
              <span className="brand-icon">
                <Sparkles size={20} />
              </span>

              <span>
                Sync<span className="brand-accent">SaS</span>
              </span>
            </div>

            <div className="auth-heading">
              <div className="eyebrow">
                <Sparkles size={14} />
                {isRegister ? "GET STARTED" : "WELCOME BACK"}
              </div>

              <h2>
                {isRegister
                  ? "Create your account"
                  : "Sign in to SyncSaS"}
              </h2>

              <p>
                {isRegister
                  ? "Start organizing your work with a little help from AI."
                  : "Enter your details to access your productivity workspace."}
              </p>
            </div>

            <div className="auth-tabs">
              <button
                type="button"
                className={mode === "login" ? "active" : ""}
                onClick={() => switchMode("login")}
              >
                Sign in
              </button>

              <button
                type="button"
                className={mode === "register" ? "active" : ""}
                onClick={() => switchMode("register")}
              >
                Create account
              </button>
            </div>

            {message && (
              <div className={`notice ${messageType}`}>
                {messageType === "success" ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <CircleAlert size={18} />
                )}

                <span>{message}</span>
              </div>
            )}

            <form
              className="auth-form"
              onSubmit={handleAuthSubmit}
            >
              {isRegister && (
                <div className="form-field">
                  <label htmlFor="name">Full name</label>

                  <div className="input-wrap">
                    <UserRound size={18} />

                    <input
                      id="name"
                      name="name"
                      type="text"
                      placeholder="Your name"
                      value={authForm.name}
                      onChange={handleAuthChange}
                      autoComplete="name"
                      maxLength={80}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="form-field">
                <label htmlFor="email">Email address</label>

                <div className="input-wrap">
                  <Mail size={18} />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    value={authForm.email}
                    onChange={handleAuthChange}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="password">Password</label>

                <div className="input-wrap">
                  <LockKeyhole size={18} />

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={authForm.password}
                    onChange={handleAuthChange}
                    autoComplete={
                      isRegister
                        ? "new-password"
                        : "current-password"
                    }
                    minLength={8}
                    required
                  />

                  <button
                    className="password-toggle"
                    type="button"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>

                {isRegister && (
                  <span className="field-hint">
                    Use at least 8 characters.
                  </span>
                )}
              </div>

              <button
                className="submit-button"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isRegister
                    ? "Create account"
                    : "Sign in"}

                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <p className="auth-switch">
              {isRegister
                ? "Already have an account?"
                : "New to SyncSaS?"}{" "}

              <button
                type="button"
                onClick={() =>
                  switchMode(
                    isRegister ? "login" : "register"
                  )
                }
              >
                {isRegister
                  ? "Sign in"
                  : "Create an account"}
              </button>
            </p>

            <div className="auth-security">
              <LockKeyhole size={14} />
              Your connection is protected with secure authentication.
            </div>
          </div>
        </section>
      </main>
    );
  }

  const totalTasks = stats?.totalTasks ?? 0;
  const pendingTasks = stats?.pendingTasks ?? 0;
  const inProgressTasks = stats?.inProgressTasks ?? 0;
  const completedTasks = stats?.completedTasks ?? 0;
  const overdueTasks = stats?.overdueTasks ?? 0;

  // Dashboard
  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <a className="brand" href="/">
          <span className="brand-icon">
            <Sparkles size={21} />
          </span>

          <span>
            Sync<span className="brand-accent">SaS</span>
          </span>
        </a>

        <div className="header-user">
          <span className="user-greeting">
            {user?.name
              ? `Hi, ${user.name}`
              : "My workspace"}
          </span>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            <span>Log out</span>
          </button>
        </div>
      </header>

      <section className="dashboard-content">
        <div className="welcome-block">
          <div className="eyebrow">
            <Sparkles size={15} /> YOUR WORKSPACE
          </div>

          <div className="welcome-row">
            <div>
              <h1>Let's get things done.</h1>

              <p>
                Plan your work, focus on priorities, and keep
                moving forward.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={openCreateModal}
            >
              <Plus size={18} /> Create task
            </button>
          </div>
        </div>

        {message && (
          <div className={`notice ${messageType}`}>
            <CheckCircle2 size={18} />
            <span>{message}</span>

            <button
              className="notice-close"
              onClick={() => setMessage("")}
              aria-label="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="stats-heading">
          <div>
            <h2>Overview</h2>
            <p>Your task activity at a glance</p>
          </div>
        </div>

        <div className="stats-grid">
          <StatCard
            icon={<ListTodo size={21} />}
            label="Total tasks"
            value={totalTasks}
            color="purple"
          />

          <StatCard
            icon={<Clock3 size={21} />}
            label="Pending"
            value={pendingTasks}
            color="orange"
          />

          <StatCard
            icon={<Sparkles size={21} />}
            label="In progress"
            value={inProgressTasks}
            color="blue"
          />

          <StatCard
            icon={<CheckCircle2 size={21} />}
            label="Completed"
            value={completedTasks}
            color="green"
          />
        </div>

        {overdueTasks > 0 && (
          <div className="overdue-banner">
            <CircleAlert size={18} />

            You have {overdueTasks} overdue{" "}
            {overdueTasks === 1 ? "task" : "tasks"}.
            Review your deadlines.
          </div>
        )}

        <section className="tasks-section">
          <div className="tasks-heading">
            <div>
              <h2>My tasks</h2>

              <p>
                Manage and track everything you need to do.
              </p>
            </div>

            <span className="task-count">
              {tasks.length} shown
            </span>
          </div>

          {/* Search, filters and sorting */}
          <div className="filters-panel">
            <div className="search-box">
              <Search size={18} />

              <input
                type="search"
                placeholder="Search tasks..."
                value={searchInput}
                onChange={(event) =>
                  setSearchInput(event.target.value)
                }
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(event) => {
                setPriorityFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <input
              className="category-filter"
              type="text"
              placeholder="Category"
              value={categoryFilter}
              maxLength={50}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
              }}
            />

            {/* Sorting dropdown */}
            <select
              className="sort-filter"
              aria-label="Sort tasks"
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value);
                setPage(1);
              }}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>

              <option value="deadline_asc">
                Deadline: Earliest first
              </option>

              <option value="deadline_desc">
                Deadline: Latest first
              </option>

              <option value="priority_desc">
                Priority: High to Low
              </option>

              <option value="priority_asc">
                Priority: Low to High
              </option>

              <option value="title_asc">
                Title: A to Z
              </option>

              <option value="title_desc">
                Title: Z to A
              </option>
            </select>

            <button
              className="clear-filters"
              onClick={clearFilters}
            >
              Clear
            </button>
          </div>

          {taskError && (
            <div className="notice error">
              <CircleAlert size={18} />
              <span>{taskError}</span>
            </div>
          )}

          {tasksLoading ? (
            <div className="tasks-loading">
              <span className="spinner"></span>
              Loading your tasks...
            </div>
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <ListTodo size={30} />
              </div>

              <h3>No tasks found</h3>

              <p>
                {search ||
                statusFilter ||
                priorityFilter ||
                categoryFilter
                  ? "Try changing your search or filters."
                  : "You haven't created any tasks yet. Add your first task to get started."}
              </p>

              <button
                className="primary-button"
                onClick={openCreateModal}
              >
                <Plus size={18} /> Create your first task
              </button>
            </div>
          ) : (
            <div className="task-list">
              {tasks.map((task) => (
                <TaskCard
                  key={task._id}
                  task={task}
                  onEdit={openEditModal}
                  onDelete={deleteTask}
                  onStatusChange={changeTaskStatus}
                  disabled={actionLoading}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                disabled={page <= 1 || tasksLoading}
                onClick={() =>
                  setPage((value) =>
                    Math.max(1, value - 1)
                  )
                }
              >
                Previous
              </button>

              <span>
                Page {page} of {totalPages}
              </span>

              <button
                disabled={
                  page >= totalPages || tasksLoading
                }
                onClick={() =>
                  setPage((value) =>
                    Math.min(totalPages, value + 1)
                  )
                }
              >
                Next
              </button>
            </div>
          )}
        </section>
      </section>

      {/* Task modal */}
      {modalOpen && (
        <TaskModal
          editingTask={editingTask}
          form={taskForm}
          error={formError}
          loading={actionLoading}
          onChange={updateTaskForm}
          onClose={() => setModalOpen(false)}
          onSubmit={saveTask}
          onAddSubtask={addSubtask}
          onUpdateSubtask={updateSubtask}
          onRemoveSubtask={removeSubtask}
          onGenerateDescription={generateDescription}
          onGenerateSubtasks={generateSubtasksWithAI}
          aiDescriptionLoading={aiDescriptionLoading}
          aiSubtasksLoading={aiSubtasksLoading}
        />
      )}
    </main>
  );
}

// Dashboard statistic card
function StatCard({ icon, label, value, color }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${color}`}>
        {icon}
      </div>

      <p>{label}</p>
      <strong>{value}</strong>
    </article>
  );
}

// Task card
function TaskCard({
  task,
  onEdit,
  onDelete,
  onStatusChange,
  disabled,
}) {
  const subtasks = task.subtasks || [];

  const completedSubtasks = subtasks.filter(
    (item) => item.completed
  ).length;

  const isOverdue =
    task.deadline &&
    new Date(task.deadline) <
      new Date(new Date().toDateString()) &&
    task.status !== "Completed";

  const formattedDeadline = task.deadline
    ? new Date(task.deadline).toLocaleDateString(
        undefined,
        {
          day: "numeric",
          month: "short",
          year: "numeric",
        }
      )
    : "No deadline";

  return (
    <article className="task-card">
      <div className="task-main">
        <div className="task-title-line">
          <h3>{task.title}</h3>

          <span
            className={`priority-badge ${task.priority?.toLowerCase()}`}
          >
            {task.priority}
          </span>
        </div>

        {task.description && (
          <p className="task-description">
            {task.description}
          </p>
        )}

        <div className="task-meta">
          <span className="category-chip">
            {task.category || "General"}
          </span>

          <span
            className={`deadline ${isOverdue ? "overdue" : ""}`}
          >
            <CalendarDays size={14} />
            {formattedDeadline}
            {isOverdue && " · Overdue"}
          </span>

          {subtasks.length > 0 && (
            <span className="subtask-progress">
              <Check size={14} />
              {completedSubtasks}/{subtasks.length} subtasks
            </span>
          )}
        </div>
      </div>

      <div className="task-actions">
        <select
          aria-label={`Change status for ${task.title}`}
          className={`status-select ${task.status?.toLowerCase().replace(" ", "-")}`}
          value={task.status}
          disabled={disabled}
          onChange={(event) =>
            onStatusChange(task, event.target.value)
          }
        >
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>

        <button
          className="icon-button"
          title="Edit task"
          aria-label={`Edit ${task.title}`}
          disabled={disabled}
          onClick={() => onEdit(task)}
        >
          <Edit3 size={17} />
        </button>

        <button
          className="icon-button delete"
          title="Delete task"
          aria-label={`Delete ${task.title}`}
          disabled={disabled}
          onClick={() => onDelete(task)}
        >
          <Trash2 size={17} />
        </button>
      </div>
    </article>
  );
}

// Create and edit task modal
function TaskModal({
  editingTask,
  form,
  error,
  loading,
  onChange,
  onClose,
  onSubmit,
  onAddSubtask,
  onUpdateSubtask,
  onRemoveSubtask,
  onGenerateDescription,
  onGenerateSubtasks,
  aiDescriptionLoading,
  aiSubtasksLoading,
}) {
  const aiBusy =
    aiDescriptionLoading || aiSubtasksLoading;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !loading &&
          !aiBusy
        ) {
          onClose();
        }
      }}
    >
      <section
        className="task-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">
              <Sparkles size={14} /> TASK DETAILS
            </span>

            <h2 id="task-modal-title">
              {editingTask
                ? "Edit task"
                : "Create a task"}
            </h2>

            <p>Give your task the details it needs.</p>
          </div>

          <button
            className="icon-button"
            onClick={onClose}
            disabled={loading || aiBusy}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="notice error">
            <CircleAlert size={17} />
            <span>{error}</span>
          </div>
        )}

        <form className="task-form" onSubmit={onSubmit}>
          <div className="form-field">
            <label htmlFor="task-title">
              Task title *
            </label>

            <input
              id="task-title"
              name="title"
              value={form.title}
              onChange={onChange}
              placeholder="What needs to get done?"
              maxLength={150}
              required
              autoFocus
            />
          </div>

          <div className="form-field">
            <label htmlFor="task-description">
              Description
            </label>

            <textarea
              id="task-description"
              name="description"
              value={form.description}
              onChange={onChange}
              placeholder="Add some details about this task..."
              maxLength={2000}
              rows={3}
            />

            <div className="ai-action-row">
              <button
                type="button"
                className="ai-button"
                onClick={onGenerateDescription}
                disabled={
                  loading ||
                  aiBusy ||
                  !form.title.trim()
                }
              >
                <Sparkles size={15} />

                {aiDescriptionLoading
                  ? "Generating..."
                  : "Generate with AI"}
              </button>
            </div>

            <span className="field-hint">
              {form.description.length}/2000 characters
            </span>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="task-priority">
                Priority
              </label>

              <select
                id="task-priority"
                name="priority"
                value={form.priority}
                onChange={onChange}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="task-status">
                Status
              </label>

              <select
                id="task-status"
                name="status"
                value={form.status}
                onChange={onChange}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">
                  In Progress
                </option>
                <option value="Completed">
                  Completed
                </option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="task-deadline">
                Deadline
              </label>

              <input
                id="task-deadline"
                name="deadline"
                type="date"
                value={form.deadline}
                onChange={onChange}
              />
            </div>

            <div className="form-field">
              <label htmlFor="task-category">
                Category
              </label>

              <input
                id="task-category"
                name="category"
                value={form.category}
                onChange={onChange}
                placeholder="General"
                maxLength={50}
              />
            </div>
          </div>

          <div className="subtasks-editor">
            <div className="subtasks-editor-heading">
              <div>
                <h3>Subtasks</h3>
                <p>
                  Break this task into smaller steps.
                </p>
              </div>

              <div className="subtask-heading-actions">
                <button
                  type="button"
                  className="ai-button"
                  onClick={onGenerateSubtasks}
                  disabled={
                    loading ||
                    aiBusy ||
                    !form.title.trim() ||
                    form.subtasks.length >= 50
                  }
                >
                  <Sparkles size={15} />

                  {aiSubtasksLoading
                    ? "Generating..."
                    : "Generate with AI"}
                </button>

                <button
                  type="button"
                  className="add-subtask-button"
                  onClick={onAddSubtask}
                  disabled={
                    form.subtasks.length >= 50 ||
                    loading ||
                    aiBusy
                  }
                >
                  <Plus size={15} /> Add step
                </button>
              </div>
            </div>

            {form.subtasks.map((subtask, index) => (
              <div
                className="subtask-edit-row"
                key={index}
              >
                <input
                  aria-label={`Subtask ${index + 1}`}
                  value={subtask.title}
                  onChange={(event) =>
                    onUpdateSubtask(
                      index,
                      "title",
                      event.target.value
                    )
                  }
                  placeholder={`Step ${index + 1}`}
                  maxLength={150}
                />

                <label className="subtask-check">
                  <input
                    type="checkbox"
                    checked={subtask.completed}
                    onChange={(event) =>
                      onUpdateSubtask(
                        index,
                        "completed",
                        event.target.checked
                      )
                    }
                  />
                  Done
                </label>

                <button
                  type="button"
                  className="icon-button delete"
                  onClick={() => onRemoveSubtask(index)}
                  aria-label={`Remove subtask ${index + 1}`}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={loading || aiBusy}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="primary-button"
              disabled={loading || aiBusy}
            >
              {loading
                ? "Saving..."
                : editingTask
                  ? "Save changes"
                  : "Create task"}

              {!loading && <ArrowRight size={17} />}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default App;
