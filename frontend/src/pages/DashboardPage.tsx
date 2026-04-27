import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

type ProductSource = {
  id: number;
  storeName: string;
  currentPrice: number;
  currency: string;
  inStock: boolean;
  lastCheckedAt: string | null;
};

type Product = {
  id: number;
  name: string;
  brand: string;
  category: string;
  imageUrl: string;
  sources: ProductSource[];
};

type WatchlistItem = {
  id: number;
  productId: number;
  targetPrice: number | null;
  restockAlertEnabled: boolean;
  isActive: boolean;
  createdAt: string;
};

export default function DashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [watchlistItems, setWatchlistItems] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [openProductId, setOpenProductId] = useState<number | null>(null);
  const [targetPrice, setTargetPrice] = useState("");
  const [restockAlertEnabled, setRestockAlertEnabled] = useState(true);
  const [submittingId, setSubmittingId] = useState<number | null>(null);

  const [removingId, setRemovingId] = useState<number | null>(null);

  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [editTargetPrice, setEditTargetPrice] = useState("");
  const [editRestockAlertEnabled, setEditRestockAlertEnabled] = useState(true);
  const [editIsActive, setEditIsActive] = useState(true);
  const [savingEditId, setSavingEditId] = useState<number | null>(null);

  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const productResponse = await fetch("/api/products");
      if (!productResponse.ok) {
        throw new Error("Failed to load products.");
      }

      const productData: Product[] = await productResponse.json();
      setProducts(productData);

      const token = localStorage.getItem("token");
      if (token) {
        const watchlistResponse = await fetch("/api/watchlist", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (watchlistResponse.ok) {
          const watchlistData: WatchlistItem[] = await watchlistResponse.json();
          setWatchlistItems(watchlistData);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function openTrackForm(productId: number) {
    setOpenProductId(productId);
    setTargetPrice("");
    setRestockAlertEnabled(true);
    setActionMessage("");
  }

  function openEditForm(item: WatchlistItem) {
    setEditingItemId(item.id);
    setEditTargetPrice(item.targetPrice !== null ? item.targetPrice.toString() : "");
    setEditRestockAlertEnabled(item.restockAlertEnabled);
    setEditIsActive(item.isActive);
    setActionMessage("");
  }

  function closeEditForm() {
    setEditingItemId(null);
    setEditTargetPrice("");
    setEditRestockAlertEnabled(true);
    setEditIsActive(true);
  }

  async function handleTrackProduct(productId: number) {
    const token = localStorage.getItem("token");

    if (!token) {
      setActionMessage("Please log in first.");
      return;
    }

    try {
      setSubmittingId(productId);
      setActionMessage("");

      const response = await fetch("/api/watchlist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId,
          targetPrice: targetPrice.trim() === "" ? null : Number(targetPrice),
          restockAlertEnabled,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        setActionMessage(errorData?.message ?? "Failed to add product to watchlist.");
        return;
      }

      const newItem: WatchlistItem = await response.json();
      setWatchlistItems((prev) => [...prev, newItem]);
      setOpenProductId(null);
      setTargetPrice("");
      setRestockAlertEnabled(true);
      setActionMessage("Product added to watchlist.");
    } catch (err) {
      console.error(err);
      setActionMessage("Something went wrong while adding the product.");
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleUpdateWatchlistItem(item: WatchlistItem) {
    const token = localStorage.getItem("token");

    if (!token) {
      setActionMessage("Please log in first.");
      return;
    }

    try {
      setSavingEditId(item.id);
      setActionMessage("");

      const updatedItem: WatchlistItem = {
        ...item,
        targetPrice: editTargetPrice.trim() === "" ? null : Number(editTargetPrice),
        restockAlertEnabled: editRestockAlertEnabled,
        isActive: editIsActive,
      };

      const response = await fetch(`/api/watchlist/${item.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: updatedItem.productId,
          targetPrice: updatedItem.targetPrice,
          restockAlertEnabled: updatedItem.restockAlertEnabled,
          isActive: updatedItem.isActive,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        setActionMessage(
          errorData?.message ?? `Failed to update watchlist item (${response.status})`
        );
        return;
      }

      setWatchlistItems((prev) =>
        prev.map((existingItem) =>
          existingItem.id === item.id ? updatedItem : existingItem
        )
      );

      closeEditForm();
      setActionMessage("Watchlist item updated.");
    } catch (err) {
      console.error(err);
      setActionMessage("Something went wrong while updating the product.");
    } finally {
      setSavingEditId(null);
    }
  }

  async function handleRemoveWatchlistItem(id: number) {
    const token = localStorage.getItem("token");

    if (!token) {
      setActionMessage("Please log in first.");
      return;
    }

    try {
      setRemovingId(id);
      setActionMessage("");

      const response = await fetch(`/api/watchlist/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        setActionMessage(`Failed to remove watchlist item (${response.status})`);
        return;
      }

      setWatchlistItems((prev) => prev.filter((item) => item.id !== id));

      if (editingItemId === id) {
        closeEditForm();
      }

      setActionMessage("Product removed from watchlist.");
    } catch (err) {
      console.error(err);
      setActionMessage("Something went wrong while removing the product.");
    } finally {
      setRemovingId(null);
    }
  }

  function getProductById(productId: number) {
    return products.find((product) => product.id === productId);
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg">
        <p className="text-sm uppercase tracking-wide text-blue-300">
          Dashboard
        </p>
        <h2 className="mt-2 text-3xl font-semibold text-white">
          Tracked product catalog
        </h2>
        <p className="mt-2 max-w-2xl text-slate-300">
          Browse products, then add them to your watchlist with a target price
          and restock tracking.
        </p>
      </section>

      {actionMessage && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
          {actionMessage}
        </div>
      )}

      {!loading && !error && (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg">
          <div className="mb-4">
            <p className="text-sm uppercase tracking-wide text-blue-300">
              My Watchlist
            </p>
            <h3 className="mt-2 text-2xl font-semibold text-white">
              Saved items
            </h3>
          </div>

          {watchlistItems.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4 text-slate-300">
              No watchlist items yet.
            </div>
          ) : (
            <div className="space-y-4">
              {watchlistItems.map((item) => {
                const product = getProductById(item.productId);
                const isEditing = editingItemId === item.id;

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-white/10 bg-slate-900/40 p-4"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div>
                        <h4 className="text-lg font-semibold text-white">
                          {product?.name ?? `Product #${item.productId}`}
                        </h4>
                        <p className="text-sm text-slate-400">
                          {product?.brand ?? "Unknown brand"}
                        </p>

                        <div className="mt-3 space-y-1 text-sm text-slate-300">
                          <p>
                            Target price:{" "}
                            {item.targetPrice !== null ? item.targetPrice.toFixed(2) : "None"}
                          </p>
                          <p>
                            Restock alert: {item.restockAlertEnabled ? "Enabled" : "Disabled"}
                          </p>
                          <p>Status: {item.isActive ? "Active" : "Inactive"}</p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditForm(item)}
                          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleRemoveWatchlistItem(item.id)}
                          disabled={removingId === item.id}
                          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-500 disabled:opacity-60"
                        >
                          {removingId === item.id ? "Removing..." : "Remove"}
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="mt-4 space-y-4 rounded-xl border border-white/10 bg-slate-950/50 p-4">
                        <div>
                          <label className="mb-2 block text-sm text-slate-300">
                            Target price
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editTargetPrice}
                            onChange={(e) => setEditTargetPrice(e.target.value)}
                            placeholder="e.g. 1250"
                            className="w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-white outline-none"
                          />
                        </div>

                        <label className="flex items-center gap-2 text-sm text-slate-300">
                          <input
                            type="checkbox"
                            checked={editRestockAlertEnabled}
                            onChange={(e) => setEditRestockAlertEnabled(e.target.checked)}
                          />
                          Enable restock alert
                        </label>

                        <label className="flex items-center gap-2 text-sm text-slate-300">
                          <input
                            type="checkbox"
                            checked={editIsActive}
                            onChange={(e) => setEditIsActive(e.target.checked)}
                          />
                          Watchlist item active
                        </label>

                        <div className="flex gap-2">
                          <button
                            onClick={() => handleUpdateWatchlistItem(item)}
                            disabled={savingEditId === item.id}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
                          >
                            {savingEditId === item.id ? "Saving..." : "Save changes"}
                          </button>

                          <button
                            onClick={closeEditForm}
                            className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/15"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {loading && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-slate-300">
          Loading products...
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-red-200">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => {
            const isTracked = watchlistItems.some((item) => item.productId === product.id);
            const isOpen = openProductId === product.id;

            return (
              <div
                key={product.id}
                className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-lg"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-blue-300">
                      {product.category}
                    </p>

                    <Link
                      to={`/products/${product.id}`}
                      className="mt-1 block text-lg font-semibold text-white transition hover:text-blue-300"
                    >
                      {product.name}
                    </Link>

                    <p className="text-sm text-slate-400">{product.brand}</p>
                  </div>

                  <div className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-300">
                    {product.sources.length} source
                    {product.sources.length === 1 ? "" : "s"}
                  </div>
                </div>

                <div className="space-y-3">
                  {product.sources.map((source) => (
                    <div
                      key={source.id}
                      className="rounded-xl border border-white/10 bg-slate-900/50 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-white">
                          {source.storeName}
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            source.inStock ? "text-emerald-300" : "text-red-300"
                          }`}
                        >
                          {source.inStock ? "In stock" : "Out of stock"}
                        </span>
                      </div>

                      <div className="mt-2 text-2xl font-semibold text-white">
                        {source.currentPrice.toFixed(2)} {source.currency}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  {isTracked ? (
                    <div className="inline-flex rounded-lg bg-emerald-500/15 px-3 py-2 text-sm font-medium text-emerald-300">
                      Tracked
                    </div>
                  ) : (
                    <button
                      onClick={() => openTrackForm(product.id)}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
                    >
                      Track
                    </button>
                  )}
                </div>

                <div className="mt-3">
                  <Link
                    to={`/products/${product.id}`}
                    className="text-sm font-medium text-blue-400 transition hover:text-blue-300"
                  >
                    View details
                  </Link>
                </div>

                {!isTracked && isOpen && (
                  <div className="mt-4 space-y-4 rounded-xl border border-white/10 bg-slate-900/40 p-4">
                    <div>
                      <label className="mb-2 block text-sm text-slate-300">
                        Target price
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={targetPrice}
                        onChange={(e) => setTargetPrice(e.target.value)}
                        placeholder="e.g. 1250"
                        className="w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-white outline-none"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-sm text-slate-300">
                      <input
                        type="checkbox"
                        checked={restockAlertEnabled}
                        onChange={(e) => setRestockAlertEnabled(e.target.checked)}
                      />
                      Enable restock alert
                    </label>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleTrackProduct(product.id)}
                        disabled={submittingId === product.id}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
                      >
                        {submittingId === product.id ? "Saving..." : "Save"}
                      </button>

                      <button
                        onClick={() => setOpenProductId(null)}
                        className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/15"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}