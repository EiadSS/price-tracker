import { useEffect, useState } from "react";

type AlertItem = {
  id: number;
  message: string;
  alertType: string;
  triggeredAt: string;
  isRead: boolean;
};

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingId, setMarkingId] = useState<number | null>(null);

  useEffect(() => {
    async function loadAlerts() {
      const token = localStorage.getItem("token");

      if (!token) {
        setError("No token found. Please log in first.");
        setLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/alerts", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          setError(`Failed to load alerts (${res.status})`);
          setLoading(false);
          return;
        }

        const data = await res.json();
        console.log("alerts response:", data);
        setAlerts(data);
      } catch (err) {
        console.error(err);
        setError("Something went wrong while loading alerts.");
      } finally {
        setLoading(false);
      }
    }

    loadAlerts();
  }, []);

  async function handleMarkAsRead(id: number) {
    const token = localStorage.getItem("token");

    if (!token) {
      setError("No token found. Please log in first.");
      return;
    }

    try {
      setMarkingId(id);

      const res = await fetch(`/api/alerts/${id}/read`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        setError(`Failed to mark alert as read (${res.status})`);
        return;
      }

      setAlerts((prevAlerts) =>
        prevAlerts.map((alert) =>
          alert.id === id ? { ...alert, isRead: true } : alert
        )
      );
    } catch (err) {
      console.error(err);
      setError("Something went wrong while marking the alert as read.");
    } finally {
      setMarkingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl backdrop-blur">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-blue-400">
          Alerts
        </p>
        <h1 className="mb-2 text-3xl font-bold text-white">Your alerts</h1>
        <p className="text-sm text-slate-400">
          Price drop and restock alerts from your watchlist.
        </p>
      </div>

      {loading && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-slate-300">
          Loading alerts...
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-6 text-red-300">
          {error}
        </div>
      )}

      {!loading && !error && alerts.length === 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-slate-300">
          No alerts yet.
        </div>
      )}

      {!loading && !error && alerts.length > 0 && (
        <div className="space-y-4">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-lg"
            >
              <div className="mb-2 flex items-center justify-between gap-4">
                <span className="rounded-full bg-blue-600/20 px-3 py-1 text-xs font-semibold text-blue-300">
                  {alert.alertType}
                </span>
                <span className="text-xs text-slate-400">
                  {new Date(alert.triggeredAt).toLocaleString()}
                </span>
              </div>

              <p className="text-base text-white">{alert.message}</p>

              <div className="mt-3 flex items-center justify-between gap-4">
                <p className="text-sm text-slate-400">
                  Status: {alert.isRead ? "Read" : "Unread"}
                </p>

                {!alert.isRead && (
                  <button
                    onClick={() => handleMarkAsRead(alert.id)}
                    disabled={markingId === alert.id}
                    className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
                  >
                    {markingId === alert.id ? "Marking..." : "Mark as read"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}