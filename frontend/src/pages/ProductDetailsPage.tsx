import { Link, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";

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

type PriceHistoryPoint = {
  price: number;
  currency: string;
  checkedAt: string;
  storeName: string;
};

type WatchlistItem = {
  id: number;
  productId: number;
  targetPrice: number | null;
  restockAlertEnabled: boolean;
  isActive: boolean;
  createdAt: string;
};

function normalizeHistoryPayload(payload: unknown): PriceHistoryPoint[] {
  if (!Array.isArray(payload)) {
    return [];
  }

  return payload
    .map((item) => {
      const record = item as Record<string, unknown>;

      const rawPrice = record.price ?? record.currentPrice ?? record.amount;
      const parsedPrice =
        typeof rawPrice === "number" ? rawPrice : Number(rawPrice ?? 0);

      const checkedAt = String(
        record.checkedAt ?? record.createdAt ?? record.recordedAt ?? ""
      );

      const currency = String(record.currency ?? "CAD");

      const storeName = String(
        record.storeName ??
          record.sourceName ??
          record.productSourceStoreName ??
          "Store"
      );

      return {
        price: parsedPrice,
        currency,
        checkedAt,
        storeName,
      };
    })
    .filter(
      (point) =>
        Number.isFinite(point.price) &&
        point.price > 0 &&
        !Number.isNaN(new Date(point.checkedAt).getTime())
    )
    .sort(
      (a, b) =>
        new Date(a.checkedAt).getTime() - new Date(b.checkedAt).getTime()
    );
}

export default function ProductDetailsPage() {
  const { id } = useParams();
  const productId = Number(id);

  const [product, setProduct] = useState<Product | null>(null);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryPoint[]>([]);
  const [watchlistItem, setWatchlistItem] = useState<WatchlistItem | null>(null);

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [watchlistLoading, setWatchlistLoading] = useState(true);

  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [watchlistError, setWatchlistError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [isEditingWatch, setIsEditingWatch] = useState(false);
  const [watchTargetPrice, setWatchTargetPrice] = useState("");
  const [watchRestockAlertEnabled, setWatchRestockAlertEnabled] = useState(true);
  const [watchIsActive, setWatchIsActive] = useState(true);
  const [savingWatch, setSavingWatch] = useState(false);
  const [removingWatch, setRemovingWatch] = useState(false);

  useEffect(() => {
    async function loadPageData() {
      try {
        setLoading(true);
        setHistoryLoading(true);
        setWatchlistLoading(true);
        setError("");
        setHistoryError("");
        setWatchlistError("");
        setActionMessage("");

        const productResponse = await fetch("/api/products");

        if (!productResponse.ok) {
          throw new Error("Failed to load product details.");
        }

        const products: Product[] = await productResponse.json();
        const selectedProduct =
          products.find((p) => p.id === productId) ?? null;

        if (!selectedProduct) {
          setError("Product not found.");
          return;
        }

        setProduct(selectedProduct);

        try {
          const historyResponse = await fetch(
            `/api/products/${productId}/history`
          );

          if (historyResponse.status === 404) {
            setHistoryError("History endpoint not available yet.");
          } else if (!historyResponse.ok) {
            setHistoryError(
              `Failed to load price history (${historyResponse.status})`
            );
          } else {
            const historyPayload = await historyResponse.json();
            setPriceHistory(normalizeHistoryPayload(historyPayload));
          }
        } catch (historyErr) {
          console.error(historyErr);
          setHistoryError("Something went wrong while loading price history.");
        }

        try {
          const token = localStorage.getItem("token");

          if (!token) {
            setWatchlistError("No token found.");
          } else {
            const watchlistResponse = await fetch("/api/watchlist", {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            });

            if (!watchlistResponse.ok) {
              setWatchlistError(
                `Failed to load watch settings (${watchlistResponse.status})`
              );
            } else {
              const watchlistItems: WatchlistItem[] =
                await watchlistResponse.json();

              const existingItem =
                watchlistItems.find((item) => item.productId === productId) ??
                null;

              setWatchlistItem(existingItem);

              if (existingItem) {
                setWatchTargetPrice(
                  existingItem.targetPrice !== null
                    ? existingItem.targetPrice.toString()
                    : ""
                );
                setWatchRestockAlertEnabled(existingItem.restockAlertEnabled);
                setWatchIsActive(existingItem.isActive);
              } else {
                setWatchTargetPrice("");
                setWatchRestockAlertEnabled(true);
                setWatchIsActive(true);
              }
            }
          }
        } catch (watchErr) {
          console.error(watchErr);
          setWatchlistError("Something went wrong while loading watch settings.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
        setHistoryLoading(false);
        setWatchlistLoading(false);
      }
    }

    if (!Number.isNaN(productId)) {
      loadPageData();
    } else {
      setError("Invalid product id.");
      setLoading(false);
      setHistoryLoading(false);
      setWatchlistLoading(false);
    }
  }, [productId]);

  const bestPriceSource = useMemo(() => {
    if (!product || product.sources.length === 0) return null;

    return [...product.sources].sort((a, b) => a.currentPrice - b.currentPrice)[0];
  }, [product]);

  const latestHistoryPoint = useMemo(() => {
    if (priceHistory.length === 0) return null;
    return priceHistory[priceHistory.length - 1];
  }, [priceHistory]);

  const lowestHistoryPoint = useMemo(() => {
    if (priceHistory.length === 0) return null;

    return priceHistory.reduce((lowest, current) =>
      current.price < lowest.price ? current : lowest
    );
  }, [priceHistory]);

  const highestHistoryPoint = useMemo(() => {
    if (priceHistory.length === 0) return null;

    return priceHistory.reduce((highest, current) =>
      current.price > highest.price ? current : highest
    );
  }, [priceHistory]);

  const chartData = useMemo(() => {
    if (priceHistory.length === 0) {
      return null;
    }

    const width = 900;
    const height = 260;
    const padding = 32;

    const minPrice = Math.min(...priceHistory.map((point) => point.price));
    const maxPrice = Math.max(...priceHistory.map((point) => point.price));
    const range = maxPrice - minPrice || 1;

    const points = priceHistory.map((point, index) => {
      const x =
        padding +
        (index * (width - padding * 2)) /
          Math.max(priceHistory.length - 1, 1);

      const y =
        height -
        padding -
        ((point.price - minPrice) / range) * (height - padding * 2);

      return {
        x,
        y,
        point,
      };
    });

    const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");

    return {
      width,
      height,
      padding,
      minPrice,
      maxPrice,
      points,
      polylinePoints,
    };
  }, [priceHistory]);

  function openCreateWatchForm() {
    setIsEditingWatch(true);
    setWatchTargetPrice("");
    setWatchRestockAlertEnabled(true);
    setWatchIsActive(true);
    setActionMessage("");
  }

  function openEditWatchForm() {
    if (watchlistItem) {
      setWatchTargetPrice(
        watchlistItem.targetPrice !== null
          ? watchlistItem.targetPrice.toString()
          : ""
      );
      setWatchRestockAlertEnabled(watchlistItem.restockAlertEnabled);
      setWatchIsActive(watchlistItem.isActive);
    }

    setIsEditingWatch(true);
    setActionMessage("");
  }

  function closeWatchForm() {
    if (watchlistItem) {
      setWatchTargetPrice(
        watchlistItem.targetPrice !== null
          ? watchlistItem.targetPrice.toString()
          : ""
      );
      setWatchRestockAlertEnabled(watchlistItem.restockAlertEnabled);
      setWatchIsActive(watchlistItem.isActive);
    } else {
      setWatchTargetPrice("");
      setWatchRestockAlertEnabled(true);
      setWatchIsActive(true);
    }

    setIsEditingWatch(false);
  }

  async function handleSaveWatchSettings() {
    const token = localStorage.getItem("token");

    if (!token) {
      setActionMessage("Please log in first.");
      return;
    }

    try {
      setSavingWatch(true);
      setActionMessage("");

      if (watchlistItem) {
        const updatedItem: WatchlistItem = {
          ...watchlistItem,
          targetPrice:
            watchTargetPrice.trim() === "" ? null : Number(watchTargetPrice),
          restockAlertEnabled: watchRestockAlertEnabled,
          isActive: watchIsActive,
        };

        const response = await fetch(`/api/watchlist/${watchlistItem.id}`, {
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
            errorData?.message ??
              `Failed to update watch settings (${response.status})`
          );
          return;
        }

        setWatchlistItem(updatedItem);
        setActionMessage("Watch settings updated.");
      } else {
        const response = await fetch("/api/watchlist", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            productId,
            targetPrice:
              watchTargetPrice.trim() === "" ? null : Number(watchTargetPrice),
            restockAlertEnabled: watchRestockAlertEnabled,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          setActionMessage(
            errorData?.message ??
              `Failed to create watch settings (${response.status})`
          );
          return;
        }

        const newItem: WatchlistItem = await response.json();
        setWatchlistItem(newItem);
        setWatchTargetPrice(
          newItem.targetPrice !== null ? newItem.targetPrice.toString() : ""
        );
        setWatchRestockAlertEnabled(newItem.restockAlertEnabled);
        setWatchIsActive(newItem.isActive);
        setActionMessage("Product added to watchlist.");
      }

      setIsEditingWatch(false);
    } catch (err) {
      console.error(err);
      setActionMessage("Something went wrong while saving watch settings.");
    } finally {
      setSavingWatch(false);
    }
  }

  async function handleRemoveWatchSettings() {
    if (!watchlistItem) {
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setActionMessage("Please log in first.");
      return;
    }

    try {
      setRemovingWatch(true);
      setActionMessage("");

      const response = await fetch(`/api/watchlist/${watchlistItem.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        setActionMessage(
          `Failed to remove watch settings (${response.status})`
        );
        return;
      }

      setWatchlistItem(null);
      setWatchTargetPrice("");
      setWatchRestockAlertEnabled(true);
      setWatchIsActive(true);
      setIsEditingWatch(false);
      setActionMessage("Product removed from watchlist.");
    } catch (err) {
      console.error(err);
      setActionMessage("Something went wrong while removing this product.");
    } finally {
      setRemovingWatch(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-wide text-blue-300">
            Product Details
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-white">
            Product overview
          </h1>
        </div>

        <Link
          to="/"
          className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/15"
        >
          Back to dashboard
        </Link>
      </div>

      {actionMessage && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
          {actionMessage}
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-slate-300">
          Loading product...
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-red-200">
          {error}
        </div>
      )}

      {!loading && !error && product && (
        <>
          <section className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="text-sm uppercase tracking-wide text-blue-300">
                  {product.category}
                </p>
                <h2 className="mt-2 text-3xl font-semibold text-white">
                  {product.name}
                </h2>
                <p className="mt-2 text-slate-400">{product.brand}</p>
              </div>

              <div className="min-w-[240px] rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <p className="text-sm text-slate-400">Best current price</p>

                {bestPriceSource ? (
                  <>
                    <div className="mt-2 text-3xl font-semibold text-white">
                      {bestPriceSource.currentPrice.toFixed(2)}{" "}
                      {bestPriceSource.currency}
                    </div>
                    <p className="mt-2 text-sm text-slate-300">
                      at {bestPriceSource.storeName}
                    </p>
                    <p
                      className={`mt-1 text-sm font-medium ${
                        bestPriceSource.inStock
                          ? "text-emerald-300"
                          : "text-red-300"
                      }`}
                    >
                      {bestPriceSource.inStock ? "In stock" : "Out of stock"}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-slate-300">No source data yet.</p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg">
            <div className="mb-4">
              <p className="text-sm uppercase tracking-wide text-blue-300">
                Watch Settings
              </p>
              <h3 className="mt-2 text-2xl font-semibold text-white">
                Track this product
              </h3>
            </div>

            {watchlistLoading && (
              <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4 text-slate-300">
                Loading watch settings...
              </div>
            )}

            {!watchlistLoading && watchlistError && (
              <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4 text-yellow-200">
                {watchlistError}
              </div>
            )}

            {!watchlistLoading && !watchlistError && !watchlistItem && !isEditingWatch && (
              <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4">
                <p className="text-slate-300">
                  You are not tracking this product yet.
                </p>

                <button
                  onClick={openCreateWatchForm}
                  className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
                >
                  Track this product
                </button>
              </div>
            )}

            {!watchlistLoading && !watchlistError && watchlistItem && !isEditingWatch && (
              <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-1 text-sm text-slate-300">
                    <p>
                      Target price:{" "}
                      {watchlistItem.targetPrice !== null
                        ? watchlistItem.targetPrice.toFixed(2)
                        : "None"}
                    </p>
                    <p>
                      Restock alert:{" "}
                      {watchlistItem.restockAlertEnabled ? "Enabled" : "Disabled"}
                    </p>
                    <p>Status: {watchlistItem.isActive ? "Active" : "Inactive"}</p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={openEditWatchForm}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
                    >
                      Edit
                    </button>

                    <button
                      onClick={handleRemoveWatchSettings}
                      disabled={removingWatch}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-500 disabled:opacity-60"
                    >
                      {removingWatch ? "Removing..." : "Remove"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!watchlistLoading && !watchlistError && isEditingWatch && (
              <div className="space-y-4 rounded-xl border border-white/10 bg-slate-900/40 p-4">
                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Target price
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={watchTargetPrice}
                    onChange={(e) => setWatchTargetPrice(e.target.value)}
                    placeholder="e.g. 1250"
                    className="w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-white outline-none"
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    checked={watchRestockAlertEnabled}
                    onChange={(e) => setWatchRestockAlertEnabled(e.target.checked)}
                  />
                  Enable restock alert
                </label>

                {watchlistItem && (
                  <label className="flex items-center gap-2 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      checked={watchIsActive}
                      onChange={(e) => setWatchIsActive(e.target.checked)}
                    />
                    Watchlist item active
                  </label>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={handleSaveWatchSettings}
                    disabled={savingWatch}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
                  >
                    {savingWatch ? "Saving..." : "Save settings"}
                  </button>

                  <button
                    onClick={closeWatchForm}
                    className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/15"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg">
            <div className="mb-4">
              <p className="text-sm uppercase tracking-wide text-blue-300">
                Store Prices
              </p>
              <h3 className="mt-2 text-2xl font-semibold text-white">
                Current offers
              </h3>
            </div>

            <div className="space-y-4">
              {product.sources.map((source) => (
                <div
                  key={source.id}
                  className="rounded-xl border border-white/10 bg-slate-900/50 p-4"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h4 className="text-lg font-semibold text-white">
                        {source.storeName}
                      </h4>
                      <p className="text-sm text-slate-400">
                        Last checked:{" "}
                        {source.lastCheckedAt
                          ? new Date(source.lastCheckedAt).toLocaleString()
                          : "Unknown"}
                      </p>
                    </div>

                    <div className="text-left md:text-right">
                      <div className="text-2xl font-semibold text-white">
                        {source.currentPrice.toFixed(2)} {source.currency}
                      </div>
                      <p
                        className={`mt-1 text-sm font-medium ${
                          source.inStock
                            ? "text-emerald-300"
                            : "text-red-300"
                        }`}
                      >
                        {source.inStock ? "In stock" : "Out of stock"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg">
            <div className="mb-4">
              <p className="text-sm uppercase tracking-wide text-blue-300">
                Price History
              </p>
              <h3 className="mt-2 text-2xl font-semibold text-white">
                Recent price movement
              </h3>
            </div>

            {historyLoading && (
              <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4 text-slate-300">
                Loading price history...
              </div>
            )}

            {!historyLoading && historyError && (
              <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4 text-yellow-200">
                {historyError}
              </div>
            )}

            {!historyLoading && !historyError && priceHistory.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4 text-slate-300">
                No price history yet.
              </div>
            )}

            {!historyLoading && !historyError && priceHistory.length > 0 && (
              <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4">
                    <p className="text-sm text-slate-400">Latest recorded</p>
                    <p className="mt-2 text-2xl font-semibold text-white">
                      {latestHistoryPoint?.price.toFixed(2)}{" "}
                      {latestHistoryPoint?.currency}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {latestHistoryPoint
                        ? new Date(latestHistoryPoint.checkedAt).toLocaleString()
                        : ""}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4">
                    <p className="text-sm text-slate-400">Lowest recorded</p>
                    <p className="mt-2 text-2xl font-semibold text-emerald-300">
                      {lowestHistoryPoint?.price.toFixed(2)}{" "}
                      {lowestHistoryPoint?.currency}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {lowestHistoryPoint
                        ? new Date(lowestHistoryPoint.checkedAt).toLocaleString()
                        : ""}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4">
                    <p className="text-sm text-slate-400">Highest recorded</p>
                    <p className="mt-2 text-2xl font-semibold text-red-300">
                      {highestHistoryPoint?.price.toFixed(2)}{" "}
                      {highestHistoryPoint?.currency}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {highestHistoryPoint
                        ? new Date(highestHistoryPoint.checkedAt).toLocaleString()
                        : ""}
                    </p>
                  </div>
                </div>

                {chartData && (
                  <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4">
                    <div className="mb-3 flex items-center justify-between gap-4 text-sm text-slate-400">
                      <span>
                        Min: {chartData.minPrice.toFixed(2)}{" "}
                        {latestHistoryPoint?.currency ?? "CAD"}
                      </span>
                      <span>
                        Max: {chartData.maxPrice.toFixed(2)}{" "}
                        {latestHistoryPoint?.currency ?? "CAD"}
                      </span>
                    </div>

                    <svg
                      viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                      className="h-64 w-full"
                      role="img"
                      aria-label="Price history chart"
                    >
                      <line
                        x1={chartData.padding}
                        y1={chartData.height - chartData.padding}
                        x2={chartData.width - chartData.padding}
                        y2={chartData.height - chartData.padding}
                        className="stroke-white/20"
                        strokeWidth="2"
                      />
                      <line
                        x1={chartData.padding}
                        y1={chartData.padding}
                        x2={chartData.padding}
                        y2={chartData.height - chartData.padding}
                        className="stroke-white/20"
                        strokeWidth="2"
                      />

                      <polyline
                        fill="none"
                        stroke="rgb(96 165 250)"
                        strokeWidth="4"
                        points={chartData.polylinePoints}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />

                      {chartData.points.map((entry, index) => (
                        <circle
                          key={`${entry.point.checkedAt}-${index}`}
                          cx={entry.x}
                          cy={entry.y}
                          r="4"
                          fill="rgb(255 255 255)"
                        />
                      ))}
                    </svg>

                    <div className="mt-3 flex items-center justify-between gap-4 text-xs text-slate-400">
                      <span>
                        {new Date(priceHistory[0].checkedAt).toLocaleDateString()}
                      </span>
                      <span>
                        {new Date(
                          priceHistory[priceHistory.length - 1].checkedAt
                        ).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="mb-3 text-lg font-semibold text-white">
                    Recent history points
                  </h4>

                  <div className="space-y-3">
                    {[...priceHistory]
                      .slice(-5)
                      .reverse()
                      .map((point, index) => (
                        <div
                          key={`${point.checkedAt}-${point.storeName}-${index}`}
                          className="rounded-xl border border-white/10 bg-slate-900/40 p-4"
                        >
                          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                            <div>
                              <p className="font-medium text-white">
                                {point.storeName}
                              </p>
                              <p className="text-sm text-slate-400">
                                {new Date(point.checkedAt).toLocaleString()}
                              </p>
                            </div>

                            <div className="text-left md:text-right">
                              <p className="text-xl font-semibold text-white">
                                {point.price.toFixed(2)} {point.currency}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}