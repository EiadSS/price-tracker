import { NavLink, Route, Routes, useNavigate } from "react-router-dom";
import DashboardPage from "./pages/DashboardPage";
import AlertsPage from "./pages/AlertsPage";
import LoginPage from "./pages/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute";
import RegisterPage from "./pages/RegisterPage";
import ProductDetailsPage from "./pages/ProductDetailsPage";
import SettingsPage from "./pages/SettingsPage";
import NotificationsPage from "./pages/NotificationsPage";

export default function App() {
  const navigate = useNavigate();
  const isAuthenticated = Boolean(localStorage.getItem("token"));

  function handleLogout() {
    localStorage.removeItem("token");
    navigate("/login");
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-white/10 bg-black/20 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold text-white">
              Price Tracker
            </h1>
            <p className="text-sm text-slate-400">
              Price drop and restock alerts
            </p>
          </div>

          <nav className="flex gap-3">
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `rounded-lg px-4 py-2 text-sm font-medium ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`
                  }
                >
                  Dashboard
                </NavLink>

                <NavLink
                  to="/alerts"
                  className={({ isActive }) =>
                    `rounded-lg px-4 py-2 text-sm font-medium ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`
                  }
                >
                  Alerts
                </NavLink>

                <NavLink
                  to="/settings"
                  className={({ isActive }) =>
                    `rounded-lg px-4 py-2 text-sm font-medium ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`
                  }
                >
                  Settings
                </NavLink>

                <NavLink
                  to="/notifications"
                  className={({ isActive }) =>
                    `rounded-lg px-4 py-2 text-sm font-medium ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`
                  }
                >
                  Notifications
                </NavLink>

                <button
                  onClick={handleLogout}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-500"
                >
                  Logout
                </button>
              </>
            ) : (
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `rounded-lg px-4 py-2 text-sm font-medium ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`
                }
              >
                Login
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/alerts"
            element={
              <ProtectedRoute>
                <AlertsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/products/:id"
            element={
              <ProtectedRoute>
                <ProductDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />  

          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </main>
    </div>
  );
}