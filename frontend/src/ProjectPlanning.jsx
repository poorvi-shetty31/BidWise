
import { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, CalendarDays, CheckCircle2, Clock3,
  AlertTriangle, ListTodo, Pencil, Trash2, X,
  UserRound, FolderKanban, Flag, RefreshCw
} from "lucide-react";

const API = "http://127.0.0.1:5000/api/v1";

const emptyForm = {
  title: "",
  description: "",
  project_id: "",
  assigned_to_id: "",
  priority: "Medium",
  status: "To Do",
  start_date: "",
  due_date: "",
};

const colors = {
  "To Do": { bg: "#eff6ff", color: "#2563eb" },
  "In Progress": { bg: "#fff7ed", color: "#ea580c" },
  Completed: { bg: "#ecfdf5", color: "#059669" },
  Low: { bg: "#f0fdf4", color: "#16a34a" },
  Medium: { bg: "#fff7ed", color: "#d97706" },
  High: { bg: "#fef2f2", color: "#dc2626" },
};

const styles = {
  page: {
    color: "var(--text-primary, #1e293b)",
    width: "100%",
    padding: "4px 0 30px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 25,
  },
  heading: { fontSize: 25, fontWeight: 750, margin: 0 },
  subtitle: {
    color: "var(--text-secondary, #64748b)",
    fontSize: 13,
    marginTop: 6,
  },
  button: {
    border: "none",
    borderRadius: 9,
    padding: "11px 16px",
    background: "#6366f1",
    color: "#fff",
    fontWeight: 650,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
    gap: 15,
    marginBottom: 25,
  },
  card: {
    background: "var(--card-bg, #fff)",
    border: "1px solid var(--border-color, #e5e7eb)",
    borderRadius: 12,
    padding: 18,
    minWidth: 0,
  },
  cardLabel: {
    fontSize: 12,
    color: "var(--text-secondary, #64748b)",
    marginBottom: 12,
  },
  cardValue: { fontSize: 27, fontWeight: 750 },
  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 17,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 12px",
    borderRadius: 8,
    border: "1px solid var(--border-color, #dbe1ea)",
    background: "var(--input-bg, #fff)",
    color: "var(--text-primary, #1e293b)",
    outline: "none",
    fontSize: 13,
  },
  filter: {
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid var(--border-color, #dbe1ea)",
    background: "var(--input-bg, #fff)",
    color: "var(--text-primary, #1e293b)",
    fontSize: 13,
  },
  tableWrap: {
    overflowX: "auto",
    border: "1px solid var(--border-color, #e5e7eb)",
    borderRadius: 12,
    background: "var(--card-bg, #fff)",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: 850,
    textAlign: "left",
  },
  th: {
    padding: "14px 15px",
    fontSize: 11,
    color: "var(--text-secondary, #64748b)",
    background: "var(--table-header-bg, #f8fafc)",
    borderBottom: "1px solid var(--border-color, #e5e7eb)",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: ".4px",
  },
  td: {
    padding: "15px",
    fontSize: 13,
    borderBottom: "1px solid var(--border-color, #edf0f4)",
    verticalAlign: "middle",
  },
  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15, 23, 42, .55)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 15,
    zIndex: 9999,
  },
  modal: {
    background: "var(--card-bg, #fff)",
    color: "var(--text-primary, #1e293b)",
    width: "100%",
    maxWidth: 570,
    maxHeight: "90vh",
    overflowY: "auto",
    borderRadius: 14,
    padding: 23,
    boxShadow: "0 20px 60px rgba(0,0,0,.2)",
  },
  label: {
    display: "block",
    fontSize: 12,
    fontWeight: 650,
    marginBottom: 7,
  },
  field: { marginBottom: 15 },
  badge: {
    display: "inline-block",
    borderRadius: 20,
    padding: "5px 9px",
    fontSize: 11,
    fontWeight: 700,
    whiteSpace: "nowrap",
  },
};

function Badge({ value }) {
  const c = colors[value] || { bg: "#f1f5f9", color: "#475569" };
  return (
    <span style={{ ...styles.badge, background: c.bg, color: c.color }}>
      {value}
    </span>
  );
}

function StatCard({ label, value, icon: Icon, color, detail }) {
  return (
    <div style={styles.card}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12,
      }}>
        <span style={styles.cardLabel}>{label}</span>
        <span style={{
          background: `${color}18`,
          color,
          padding: 9,
          borderRadius: 9,
        }}>
          <Icon size={18} />
        </span>
      </div>
      <div style={styles.cardValue}>{value}</div>
      <div style={{
        fontSize: 11,
        color: "var(--text-secondary, #64748b)",
        marginTop: 5,
      }}>{detail}</div>
    </div>
  );
}

export default function ProjectPlanning() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    completed: 0,
    in_progress: 0,
    todo: 0,
    overdue: 0,
    completion_percentage: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [projectFilter, setProjectFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [taskRes, projectRes, memberRes, summaryRes] =
        await Promise.all([
          fetch(`${API}/tasks`),
          fetch(`${API}/projects`),
          fetch(`${API}/team-members`),
          fetch(`${API}/tasks/summary`),
        ]);

      if (!taskRes.ok || !projectRes.ok || !memberRes.ok || !summaryRes.ok) {
        throw new Error("Unable to load planning data. Check your backend.");
      }

      const [taskData, projectData, memberData, summaryData] =
        await Promise.all([
          taskRes.json(),
          projectRes.json(),
          memberRes.json(),
          summaryRes.json(),
        ]);

      setTasks(taskData.tasks || []);
      setProjects(
        projectData.projects ||
        projectData.data ||
        []
      );
      setMembers(
        memberData.team_members ||
        memberData.members ||
        memberData.data ||
        []
      );
      setSummary(summaryData.summary || summary);
    } catch (err) {
      setError(err.message || "Something went wrong while loading data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (task.title || "").toLowerCase().includes(searchText) ||
        (task.project_name || "").toLowerCase().includes(searchText) ||
        (task.assigned_to || "").toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "All" || task.status === statusFilter;

      const matchesPriority =
        priorityFilter === "All" || task.priority === priorityFilter;

      const matchesProject =
        projectFilter === "All" ||
        String(task.project_id) === String(projectFilter);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesProject
      );
    });
  }, [tasks, search, statusFilter, priorityFilter, projectFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      project_id: projects.length ? String(projects[0].id) : "",
    });
    setShowForm(true);
  };

  const openEdit = (task) => {
    setEditingId(task.id);
    setForm({
      title: task.title || "",
      description: task.description || "",
      project_id: String(task.project_id || ""),
      assigned_to_id: task.assigned_to_id
        ? String(task.assigned_to_id)
        : "",
      priority: task.priority || "Medium",
      status: task.status || "To Do",
      start_date: task.start_date || "",
      due_date: task.due_date || "",
    });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.project_id) {
      setError("Task title and project are required.");
      return;
    }

    if (
      form.start_date &&
      form.due_date &&
      form.due_date < form.start_date
    ) {
      setError("Due date cannot be earlier than the start date.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        ...form,
        project_id: Number(form.project_id),
        assigned_to_id: form.assigned_to_id
          ? Number(form.assigned_to_id)
          : null,
      };

      const response = await fetch(
        editingId
          ? `${API}/tasks/${editingId}`
          : `${API}/tasks`,
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Unable to save task.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteTask = async (id) => {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      setError("");

      const response = await fetch(`${API}/tasks/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Unable to delete task.");
      }

      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const changeStatus = async (task, newStatus) => {
    try {
      const response = await fetch(`${API}/tasks/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Unable to update status.");
      }

      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const isOverdue = (task) =>
    task.due_date &&
    task.due_date < new Date().toISOString().slice(0, 10) &&
    task.status !== "Completed";

  const inputStyle = {
    ...styles.input,
  };

  return (
    <div style={styles.page}>
      <style>{`
        .planning-action {
          border: 1px solid var(--border-color, #e5e7eb);
          background: transparent;
          color: var(--text-secondary, #64748b);
          border-radius: 7px;
          padding: 7px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .planning-action:hover {
          background: var(--table-header-bg, #f1f5f9);
          color: var(--text-primary, #1e293b);
        }
        .planning-row:hover {
          background: var(--table-header-bg, #fafafa);
        }
        .planning-primary {
          border: none;
          background: #6366f1;
          color: white;
          border-radius: 8px;
          padding: 10px 15px;
          font-weight: 650;
          cursor: pointer;
        }
        .planning-secondary {
          border: 1px solid var(--border-color, #dbe1ea);
          background: transparent;
          color: var(--text-primary, #334155);
          border-radius: 8px;
          padding: 10px 15px;
          cursor: pointer;
        }
        .planning-select {
          max-width: 130px;
          border: 1px solid var(--border-color, #dbe1ea);
          background: var(--input-bg, #fff);
          color: var(--text-primary, #334155);
          border-radius: 7px;
          padding: 7px;
          font-size: 12px;
        }
        @media(max-width:600px) {
          .planning-form-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      <div style={styles.header}>
        <div>
          <h2 style={styles.heading}>Project Planning & Tasks</h2>
          <p style={styles.subtitle}>
            Organize project work, assign responsibilities and track progress.
          </p>
        </div>

        <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
          <button
            className="planning-secondary"
            onClick={loadData}
            title="Refresh data"
          >
            <RefreshCw size={15} />
          </button>
          <button style={styles.button} onClick={openCreate}>
            <Plus size={17} /> Create Task
          </button>
        </div>
      </div>

      {error && (
        <div style={{
          background: "#fef2f2",
          color: "#b91c1c",
          padding: 12,
          borderRadius: 8,
          marginBottom: 17,
          fontSize: 13,
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
        }}>
          <span>{error}</span>
          <button
            onClick={() => setError("")}
            style={{ border: 0, background: "none", color: "inherit", cursor: "pointer" }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div style={styles.grid}>
        <StatCard
          label="Total Tasks"
          value={summary.total}
          icon={ListTodo}
          color="#6366f1"
          detail="All project tasks"
        />
        <StatCard
          label="Completed"
          value={summary.completed}
          icon={CheckCircle2}
          color="#10b981"
          detail="Successfully finished"
        />
        <StatCard
          label="In Progress"
          value={summary.in_progress}
          icon={Clock3}
          color="#f59e0b"
          detail="Currently being worked on"
        />
        <StatCard
          label="Overdue"
          value={summary.overdue}
          icon={AlertTriangle}
          color="#ef4444"
          detail="Past due and incomplete"
        />
      </div>

      <div style={{
        ...styles.card,
        marginBottom: 22,
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
          marginBottom: 12,
        }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>
            Overall Task Completion
          </div>
          <div style={{ fontSize: 17, fontWeight: 750, color: "#6366f1" }}>
            {summary.completion_percentage || 0}%
          </div>
        </div>

        <div style={{
          height: 10,
          background: "var(--table-header-bg, #e2e8f0)",
          borderRadius: 20,
          overflow: "hidden",
        }}>
          <div style={{
            width: `${Math.min(summary.completion_percentage || 0, 100)}%`,
            height: "100%",
            background: "#6366f1",
            borderRadius: 20,
            transition: "width .3s",
          }} />
        </div>

        <div style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 10,
          fontSize: 11,
          color: "var(--text-secondary, #64748b)",
        }}>
          <span>{summary.completed} completed</span>
          <span>{summary.todo} pending</span>
        </div>
      </div>

      <div style={styles.toolbar}>
        <div style={{ flex: "1 1 200px", position: "relative" }}>
          <Search
            size={16}
            style={{
              position: "absolute",
              left: 12,
              top: 12,
              color: "#94a3b8",
            }}
          />
          <input
            style={{ ...styles.input, paddingLeft: 37 }}
            placeholder="Search tasks, projects or assignees..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          style={styles.filter}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="To Do">To Do</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>

        <select
          style={styles.filter}
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="All">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>

        <select
          style={styles.filter}
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
        >
          <option value="All">All Projects</option>
          {projects.map((project) => (
            <option key={project.id} value={String(project.id)}>
              {project.name}
            </option>
          ))}
        </select>
      </div>

      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12,
        gap: 10,
      }}>
        <h3 style={{ fontSize: 15, margin: 0 }}>Task Register</h3>
        <span style={{
          color: "var(--text-secondary, #64748b)",
          fontSize: 12,
        }}>
          {filteredTasks.length} tasks found
        </span>
      </div>

      <div style={styles.tableWrap}>
        {loading ? (
          <div style={{
            padding: 45,
            textAlign: "center",
            color: "var(--text-secondary, #64748b)",
          }}>
            Loading tasks...
          </div>
        ) : filteredTasks.length === 0 ? (
          <div style={{
            padding: 45,
            textAlign: "center",
            color: "var(--text-secondary, #64748b)",
          }}>
            <ListTodo size={35} style={{ marginBottom: 10, opacity: .5 }} />
            <div style={{ fontWeight: 650, marginBottom: 5 }}>
              No tasks found
            </div>
            <div style={{ fontSize: 12 }}>
              Create a task or adjust your filters.
            </div>
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Task</th>
                <th style={styles.th}>Project</th>
                <th style={styles.th}>Assigned To</th>
                <th style={styles.th}>Priority</th>
                <th style={styles.th}>Due Date</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map((task) => (
                <tr key={task.id} className="planning-row">
                  <td style={styles.td}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>
                      {task.title}
                    </div>
                    {task.description && (
                      <div style={{
                        color: "var(--text-secondary, #64748b)",
                        fontSize: 11,
                        maxWidth: 190,
                      }}>
                        {task.description}
                      </div>
                    )}
                    {isOverdue(task) && (
                      <div style={{
                        color: "#dc2626",
                        fontSize: 10,
                        marginTop: 5,
                        fontWeight: 700,
                      }}>
                        OVERDUE
                      </div>
                    )}
                  </td>

                  <td style={styles.td}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <FolderKanban size={15} color="#6366f1" />
                      {task.project_name || "—"}
                    </div>
                  </td>

                  <td style={styles.td}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <UserRound size={15} color="#64748b" />
                      {task.assigned_to || "Unassigned"}
                    </div>
                  </td>

                  <td style={styles.td}>
                    <Badge value={task.priority} />
                  </td>

                  <td style={styles.td}>
                    <div style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      color: isOverdue(task) ? "#dc2626" : "inherit",
                    }}>
                      <CalendarDays size={14} />
                      {task.due_date || "Not set"}
                    </div>
                  </td>

                  <td style={styles.td}>
                    <select
                      className="planning-select"
                      value={task.status}
                      onChange={(e) => changeStatus(task, e.target.value)}
                    >
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>

                  <td style={styles.td}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        className="planning-action"
                        title="Edit task"
                        onClick={() => openEdit(task)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        className="planning-action"
                        title="Delete task"
                        onClick={() => deleteTask(task.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <div
          style={styles.modalOverlay}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowForm(false);
          }}
        >
          <div style={styles.modal}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 22,
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 19 }}>
                  {editingId ? "Edit Task" : "Create New Task"}
                </h3>
                <p style={{
                  fontSize: 12,
                  color: "var(--text-secondary, #64748b)",
                  margin: "5px 0 0",
                }}>
                  Add task details and assign responsibilities.
                </p>
              </div>
              <button
                className="planning-action"
                onClick={() => setShowForm(false)}
              >
                <X size={18} />
              </button>
            </div>

            {projects.length === 0 ? (
              <div style={{
                padding: 15,
                background: "#fff7ed",
                color: "#c2410c",
                borderRadius: 8,
                fontSize: 13,
              }}>
                Please create a project before adding tasks.
              </div>
            ) : (
              <form onSubmit={handleSave}>
                <div style={styles.field}>
                  <label style={styles.label}>Task Title *</label>
                  <input
                    style={inputStyle}
                    placeholder="e.g. Design login page"
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    required
                  />
                </div>

                <div style={styles.field}>
                  <label style={styles.label}>Description</label>
                  <textarea
                    style={{ ...inputStyle, minHeight: 75, resize: "vertical" }}
                    placeholder="Describe what needs to be done..."
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </div>

                <div style={styles.field}>
                  <label style={styles.label}>Project *</label>
                  <select
                    style={inputStyle}
                    value={form.project_id}
                    onChange={(e) =>
                      setForm({ ...form, project_id: e.target.value })
                    }
                    required
                  >
                    <option value="">Select project</option>
                    {projects.map((project) => (
                      <option key={project.id} value={String(project.id)}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={styles.field}>
                  <label style={styles.label}>Assign Team Member</label>
                  <select
                    style={inputStyle}
                    value={form.assigned_to_id}
                    onChange={(e) =>
                      setForm({ ...form, assigned_to_id: e.target.value })
                    }
                  >
                    <option value="">Unassigned</option>
                    {members.map((member) => (
                      <option key={member.id} value={String(member.id)}>
                        {member.name} {member.role ? `— ${member.role}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  className="planning-form-grid"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 13,
                  }}
                >
                  <div style={styles.field}>
                    <label style={styles.label}>Priority</label>
                    <select
                      style={inputStyle}
                      value={form.priority}
                      onChange={(e) =>
                        setForm({ ...form, priority: e.target.value })
                      }
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>

                  <div style={styles.field}>
                    <label style={styles.label}>Status</label>
                    <select
                      style={inputStyle}
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value })
                      }
                    >
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>

                  <div style={styles.field}>
                    <label style={styles.label}>Start Date</label>
                    <input
                      type="date"
                      style={inputStyle}
                      value={form.start_date}
                      onChange={(e) =>
                        setForm({ ...form, start_date: e.target.value })
                      }
                    />
                  </div>

                  <div style={styles.field}>
                    <label style={styles.label}>Due Date</label>
                    <input
                      type="date"
                      style={inputStyle}
                      value={form.due_date}
                      min={form.start_date || undefined}
                      onChange={(e) =>
                        setForm({ ...form, due_date: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 9,
                  marginTop: 12,
                }}>
                  <button
                    type="button"
                    className="planning-secondary"
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="planning-primary"
                    disabled={saving}
                    style={{ opacity: saving ? .7 : 1 }}
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update Task"
                        : "Create Task"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
