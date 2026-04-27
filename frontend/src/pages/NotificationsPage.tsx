import { useEffect, useState } from "react";

type NotificationItem = {
  id: number;
  channel: string;
  status: string;
  sentAt: string | null;
  alertId: number;
  message: string;
  alertType: string;
  triggeredAt: string;
  isRead: boolean;
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadNotifications() {
      const token = localStorage.getItem("token");

      if (!token) {
        setError("No token found. Please log in first.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/notifications", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          setError(`Failed to load notifications (${response.status})`);
          return;
        }

        const data: NotificationItem[] = await response.json();
        setNotifications(data);
      } catch (err) {
        console.error(err);
        setError("Something went wrong while loading notifications.");
      } finally {
        setLoading(false);
      }
    }

    loadNotifications();
  }, []);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg">
        <p className="text-sm uppercase tracking-wide text-blue-300">
          Notifications
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-white">
          Delivery history
        </h1>
        <p className="mt-2 text-slate-300">
          View in-app and email notification records created from your alerts.
        </p>
      </section>

      {loading && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-slate-300">
          Loading notifications...
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-red-200">
          {error}
        </div>
      )}

      {!loading && !error && notifications.length === 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-slate-300">
          No notifications yet.
        </div>
      )}

      {!loading && !error && notifications.length > 0 && (
        <div className="space-y-4">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-lg"
            >
              <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="flex gap-2">
                  <span className="rounded-full bg-blue-600/20 px-3 py-1 text-xs font-semibold text-blue-300">
                    {notification.channel}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-300">
                    {notification.status}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-300">
                    {notification.alertType}
                  </span>
                </div>

                <div className="text-xs text-slate-400 md:text-right">
                  <p>
                    Triggered:{" "}
                    {new Date(notification.triggeredAt).toLocaleString()}
                  </p>
                  <p>
                    Sent:{" "}
                    {notification.sentAt
                      ? new Date(notification.sentAt).toLocaleString()
                      : "Not sent yet"}
                  </p>
                </div>
              </div>

              <p className="text-base text-white">{notification.message}</p>

              <p className="mt-3 text-sm text-slate-400">
                Alert status: {notification.isRead ? "Read" : "Unread"}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}