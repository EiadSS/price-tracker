import { useEffect, useState } from "react";

type NotificationPreferences = {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  priceDropAlertsEnabled: boolean;
  restockAlertsEnabled: boolean;
};

export default function SettingsPage() {
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    emailEnabled: true,
    inAppEnabled: true,
    priceDropAlertsEnabled: true,
    restockAlertsEnabled: true,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadPreferences() {
      const token = localStorage.getItem("token");

      if (!token) {
        setError("No token found. Please log in first.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");
        setMessage("");

        const response = await fetch("/api/notifications/preferences", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          setError(`Failed to load preferences (${response.status})`);
          return;
        }

        const data: NotificationPreferences = await response.json();
        setPreferences(data);
      } catch (err) {
        console.error(err);
        setError("Something went wrong while loading preferences.");
      } finally {
        setLoading(false);
      }
    }

    loadPreferences();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      setError("No token found. Please log in first.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(preferences),
      });

      if (!response.ok) {
        setError(`Failed to save preferences (${response.status})`);
        return;
      }

      const data: NotificationPreferences = await response.json();
      setPreferences(data);
      setMessage("Preferences updated.");
    } catch (err) {
      console.error(err);
      setError("Something went wrong while saving preferences.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg">
        <p className="text-sm uppercase tracking-wide text-blue-300">
          Settings
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-white">
          Notification preferences
        </h1>
        <p className="mt-2 text-slate-300">
          Control how you receive price drop and restock alerts.
        </p>
      </section>

      {loading && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-slate-300">
          Loading preferences...
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-red-200">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
          {message}
        </div>
      )}

      {!loading && !error && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg"
        >
          <div className="space-y-4">
            <label className="flex items-center gap-3 text-slate-300">
              <input
                type="checkbox"
                checked={preferences.emailEnabled}
                onChange={(e) =>
                  setPreferences((prev) => ({
                    ...prev,
                    emailEnabled: e.target.checked,
                  }))
                }
              />
              Email notifications
            </label>

            <label className="flex items-center gap-3 text-slate-300">
              <input
                type="checkbox"
                checked={preferences.inAppEnabled}
                onChange={(e) =>
                  setPreferences((prev) => ({
                    ...prev,
                    inAppEnabled: e.target.checked,
                  }))
                }
              />
              In-app notifications
            </label>

            <label className="flex items-center gap-3 text-slate-300">
              <input
                type="checkbox"
                checked={preferences.priceDropAlertsEnabled}
                onChange={(e) =>
                  setPreferences((prev) => ({
                    ...prev,
                    priceDropAlertsEnabled: e.target.checked,
                  }))
                }
              />
              Price drop alerts
            </label>

            <label className="flex items-center gap-3 text-slate-300">
              <input
                type="checkbox"
                checked={preferences.restockAlertsEnabled}
                onChange={(e) =>
                  setPreferences((prev) => ({
                    ...prev,
                    restockAlertsEnabled: e.target.checked,
                  }))
                }
              />
              Restock alerts
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-6 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save preferences"}
          </button>
        </form>
      )}
    </div>
  );
}