
import { useEffect, useState } from "react";
import {
  User,
  Building2,
  Bell,
  SlidersHorizontal,
  Save,
  RotateCcw,
  CheckCircle2,
  Settings as SettingsIcon,
} from "lucide-react";

const STORAGE_KEY = "bidwise_settings";

const defaultSettings = {
  profileName: "Project Admin",
  email: "admin@bidwise.com",
  workspaceName: "BidWise Workspace",
  currency: "INR",
  dateFormat: "DD/MM/YYYY",
  defaultComplexity: "Medium",
  emailNotifications: true,
  taskReminders: true,
  projectUpdates: true,
  bidAlerts: true,
};

function loadSettings() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved
      ? { ...defaultSettings, ...JSON.parse(saved) }
      : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

function Section({ icon: Icon, title, description, children }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-start gap-3 border-b border-slate-100 p-5 sm:p-6">
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
          <Icon size={20} />
        </div>
        <div>
          <h3 className="font-bold text-slate-900">{title}</h3>
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>
      </div>
      <div className="space-y-5 p-5 sm:p-6">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function Toggle({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-semibold text-slate-700">{label}</p>
        <p className="mt-1 text-xs text-slate-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? "bg-blue-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState(loadSettings);
  const [savedMessage, setSavedMessage] = useState("");

  useEffect(() => {
    if (!savedMessage) return;
    const timeout = setTimeout(() => setSavedMessage(""), 3000);
    return () => clearTimeout(timeout);
  }, [savedMessage]);

  const updateSetting = (key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
    setSavedMessage("");
  };

  const handleSave = (event) => {
    event.preventDefault();

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setSavedMessage("Your settings have been saved successfully.");
    } catch (error) {
      console.error("Could not save settings:", error);
      setSavedMessage("Unable to save settings in this browser.");
    }
  };

  const handleReset = () => {
    const confirmed = window.confirm(
      "Reset all settings to their default values?"
    );
    if (!confirmed) return;

    setSettings({ ...defaultSettings });
    localStorage.removeItem(STORAGE_KEY);
    setSavedMessage("Settings have been reset to defaults.");
  };

  return (
    <div className="mx-auto max-w-[1100px] space-y-7 p-5 sm:p-8">
      <div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
            <SettingsIcon size={23} />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Settings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage your profile, workspace and application preferences.
            </p>
          </div>
        </div>
      </div>

      {savedMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={18} />
          {savedMessage}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <Section
          icon={User}
          title="Profile Information"
          description="Manage the administrator details displayed in your workspace."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Display Name">
              <input
                className={inputClass}
                value={settings.profileName}
                onChange={(e) =>
                  updateSetting("profileName", e.target.value)
                }
                placeholder="Enter your name"
                required
              />
            </Field>
            <Field label="Email Address">
              <input
                className={inputClass}
                type="email"
                value={settings.email}
                onChange={(e) => updateSetting("email", e.target.value)}
                placeholder="admin@example.com"
                required
              />
            </Field>
          </div>
          <p className="text-xs text-slate-400">
            These are display preferences only; they do not change an
            authentication account.
          </p>
        </Section>

        <Section
          icon={Building2}
          title="Workspace"
          description="Set the name used to identify your BidWise workspace."
        >
          <Field label="Workspace Name">
            <input
              className={inputClass}
              value={settings.workspaceName}
              onChange={(e) =>
                updateSetting("workspaceName", e.target.value)
              }
              placeholder="Enter workspace name"
              required
            />
          </Field>
        </Section>

        <Section
          icon={SlidersHorizontal}
          title="Application Preferences"
          description="Choose default formats and values for your projects."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Currency">
              <select
                className={inputClass}
                value={settings.currency}
                onChange={(e) => updateSetting("currency", e.target.value)}
              >
                <option value="INR">INR - Indian Rupee (₹)</option>
                <option value="USD">USD - US Dollar ($)</option>
                <option value="EUR">EUR - Euro (€)</option>
                <option value="GBP">GBP - British Pound (£)</option>
              </select>
            </Field>

            <Field label="Date Format">
              <select
                className={inputClass}
                value={settings.dateFormat}
                onChange={(e) => updateSetting("dateFormat", e.target.value)}
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </Field>

            <Field
              label="Default Project Complexity"
              hint="Preselected complexity when creating a new project."
            >
              <select
                className={inputClass}
                value={settings.defaultComplexity}
                onChange={(e) =>
                  updateSetting("defaultComplexity", e.target.value)
                }
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </Field>
          </div>
          <p className="text-xs text-slate-400">
            These preferences are saved here; existing project calculations
            and display formats are not automatically changed.
          </p>
        </Section>

        <Section
          icon={Bell}
          title="Notification Preferences"
          description="Choose which in-app notification preferences you want enabled."
        >
          <div className="divide-y divide-slate-100">
            <div className="py-4 first:pt-0">
              <Toggle
                label="Email Notifications"
                description="Preference for receiving email updates."
                checked={settings.emailNotifications}
                onChange={(value) =>
                  updateSetting("emailNotifications", value)
                }
              />
            </div>
            <div className="py-4">
              <Toggle
                label="Task Reminders"
                description="Reminders for upcoming task deadlines."
                checked={settings.taskReminders}
                onChange={(value) => updateSetting("taskReminders", value)}
              />
            </div>
            <div className="py-4">
              <Toggle
                label="Project Updates"
                description="Updates related to project activity and progress."
                checked={settings.projectUpdates}
                onChange={(value) => updateSetting("projectUpdates", value)}
              />
            </div>
            <div className="py-4 last:pb-0">
              <Toggle
                label="Bid Alerts"
                description="Updates related to proposal and bid activity."
                checked={settings.bidAlerts}
                onChange={(value) => updateSetting("bidAlerts", value)}
              />
            </div>
          </div>
          <p className="text-xs text-slate-400">
            These switches store your preferences only. Automatic emails and
            push notifications are not configured.
          </p>
        </Section>

        <div className="flex flex-col-reverse justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:p-5">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <RotateCcw size={17} />
            Reset Defaults
          </button>

          <button
            type="submit"
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
          >
            <Save size={17} />
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
