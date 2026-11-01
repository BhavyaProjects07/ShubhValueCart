"use client";

import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  Cloud,
  FileSpreadsheet,
  Package,
  Layers,
  Clock,
  ArrowUpDown,
  SlidersHorizontal,
  ExternalLink,
} from "lucide-react";

import UploadZone from "@/components/store/inventory/UploadZone";
import SelectedFileCard from "@/components/store/inventory/SelectedFileCard";
import PreviewCard from "@/components/store/inventory/PreviewCard";
import ProgressCard from "@/components/store/inventory/ProgressCard";
import ResultCard from "@/components/store/inventory/ResultCard";

export default function InventoryPage() {
  const searchParams = useSearchParams();

  // Tab state: "zoho" | "excel"
  const [activeTab, setActiveTab] = useState("zoho");

  // Connection status & stats
  const [connectionLoading, setConnectionLoading] = useState(true);
  const [connection, setConnection] = useState(null);

  // Products table state
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // all | in_stock | low_stock | out_of_stock | unmapped
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Sync state
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(null);
  const [syncHistory, setSyncHistory] = useState([]);

  // Stock Adjustment Modal state
  const [adjustModalProduct, setAdjustModalProduct] = useState(null);
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustReason, setAdjustReason] = useState("Physical Count Correction");
  const [adjustNotes, setAdjustNotes] = useState("");
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);

  // Legacy Excel state
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [syncExisting, setSyncExisting] = useState(true);
  const [importNew, setImportNew] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [excelSyncing, setExcelSyncing] = useState(false);
  const [excelProgress, setExcelProgress] = useState(0);
  const [excelCurrentStep, setExcelCurrentStep] = useState("");

  // Handle URL notifications after OAuth callback
  useEffect(() => {
    if (searchParams.get("zoho_connected") === "true") {
      toast.success("Successfully connected to Zoho Inventory!");
    }
    const zohoError = searchParams.get("zoho_error");
    if (zohoError) {
      toast.error(`Zoho connection error: ${zohoError}`);
    }
  }, [searchParams]);

  // Fetch connection status
  const fetchConnection = useCallback(async () => {
    try {
      setConnectionLoading(true);
      const { data } = await axios.get("/api/zoho/connection");
      setConnection(data);
    } catch (err) {
      console.error("Connection fetch error:", err);
      setConnection({ connected: false, error: err.message });
    } finally {
      setConnectionLoading(false);
    }
  }, []);

  // Fetch product catalog with Zoho statuses
  const fetchProducts = useCallback(async () => {
    try {
      setProductsLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
        filter,
      });
      if (search.trim()) {
        params.set("search", search.trim());
      }

      const { data } = await axios.get(`/api/zoho/items?${params.toString()}`);
      setProducts(data.products || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.total || 0);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to load products");
    } finally {
      setProductsLoading(false);
    }
  }, [page, filter, search]);

  // Fetch sync history and status
  const fetchSyncHistory = useCallback(async () => {
    try {
      const { data } = await axios.get("/api/zoho/sync?limit=5");
      setSyncHistory(data.logs || []);
      if (data.syncStatus) {
        setSyncProgress(data.syncStatus);
        if (data.isRunning) {
          setIsSyncing(true);
        }
      }
    } catch {
      // Non-critical
    }
  }, []);

  useEffect(() => {
    fetchConnection();
    fetchSyncHistory();
  }, [fetchConnection, fetchSyncHistory]);

  useEffect(() => {
    if (activeTab === "zoho") {
      fetchProducts();
    }
  }, [activeTab, fetchProducts]);

  // Trigger Zoho Inventory Sync with real-time progress polling
  const handleZohoSync = async () => {
    if (isSyncing) return;
    try {
      setIsSyncing(true);
      setSyncProgress({
        isRunning: true,
        step: "STARTING",
        progress: 10,
        message: "Initiating fast Zoho sync...",
      });

      // Poll every 1 second for live progress updates
      const pollTimer = setInterval(async () => {
        try {
          const { data } = await axios.get("/api/zoho/sync?limit=5");
          if (data.syncStatus) {
            setSyncProgress(data.syncStatus);
            if (!data.syncStatus.isRunning) {
              clearInterval(pollTimer);
              setIsSyncing(false);
              fetchConnection();
              fetchProducts();
              fetchSyncHistory();
            }
          }
        } catch {
          // ignore transient poll error
        }
      }, 1000);

      const { data } = await axios.post("/api/zoho/sync");
      if (data.success && !data.inProgress) {
        clearInterval(pollTimer);
        setIsSyncing(false);
        setSyncProgress(data.syncStatus || null);
        toast.success(data.message || "Inventory synced successfully!");
        fetchConnection();
        fetchProducts();
        fetchSyncHistory();
      }
    } catch (err) {
      if (err.response?.status !== 409) {
        setIsSyncing(false);
        setSyncProgress(null);
        toast.error(err.response?.data?.error || "Failed to sync with Zoho");
      }
    }
  };

  const handleForceResetSync = async () => {
    try {
      await axios.post("/api/zoho/sync?force_reset=true");
      toast.success("Sync lock reset successfully.");
      setIsSyncing(false);
      setSyncProgress(null);
      fetchSyncHistory();
    } catch {
      toast.error("Failed to reset sync lock.");
    }
  };

  // Submit Stock Adjustment to Zoho
  const handleAdjustmentSubmit = async (e) => {
    e.preventDefault();
    if (!adjustModalProduct || !adjustQty || Number(adjustQty) === 0) {
      toast.error("Please enter a valid non-zero adjustment quantity.");
      return;
    }

    try {
      setAdjustSubmitting(true);
      const { data } = await axios.post("/api/zoho/adjustments", {
        productId: adjustModalProduct.id,
        quantityAdjusted: Number(adjustQty),
        reason: adjustReason,
        description: adjustNotes,
      });

      toast.success(data.message || "Adjustment recorded in Zoho & stock updated!");
      setAdjustModalProduct(null);
      setAdjustQty("");
      setAdjustNotes("");

      fetchProducts();
      fetchConnection();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to submit adjustment");
    } finally {
      setAdjustSubmitting(false);
    }
  };

  // Legacy Excel handlers
  const handleExcelPreview = async () => {
    if (!file) {
      toast.error("Please select an Excel file.");
      return;
    }

    try {
      setPreviewLoading(true);
      setPreview(null);
      setResult(null);

      const formData = new FormData();
      formData.append("file", file);
      formData.append("syncExisting", syncExisting);
      formData.append("importNew", importNew);

      const { data } = await axios.post("/api/store/inventory/preview", formData);
      if (!data.success) throw new Error(data.error);

      setPreview(data.summary);
    } catch (error) {
      toast.error(error.response?.data?.error || error.message || "Failed to preview");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleExcelSync = async () => {
    if (!file) return;

    try {
      setExcelSyncing(true);
      setResult(null);
      setExcelProgress(20);
      setExcelCurrentStep("Uploading Excel...");

      const formData = new FormData();
      formData.append("file", file);
      formData.append("syncExisting", syncExisting);
      formData.append("importNew", importNew);

      setExcelProgress(50);
      setExcelCurrentStep("Reconciling database items...");

      const { data } = await axios.post("/api/store/inventory/sync", formData);
      if (!data.success) throw new Error(data.error);

      setExcelProgress(100);
      setExcelCurrentStep("Completed");
      setResult({ ...data.summary, timeTaken: data.timeTaken });
      toast.success("Excel sync completed!");
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.error || error.message || "Sync failed");
    } finally {
      setExcelSyncing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#6b5d52]">Inventory Management</h1>
          <p className="text-[#9a8978] mt-1 text-sm">
            Manage live stock synchronization between Shubh Value Cart and Zoho Inventory.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="inline-flex rounded-xl bg-[#ede6dd] p-1 shadow-inner">
          <button
            onClick={() => setActiveTab("zoho")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === "zoho"
                ? "bg-[#6b5d52] text-white shadow-sm"
                : "text-[#6b5d52] hover:text-black"
            }`}
          >
            <Cloud size={16} />
            Zoho Live Inventory
          </button>
          <button
            onClick={() => setActiveTab("excel")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === "excel"
                ? "bg-[#6b5d52] text-white shadow-sm"
                : "text-[#6b5d52] hover:text-black"
            }`}
          >
            <FileSpreadsheet size={16} />
            Legacy Excel Upload
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: ZOHO LIVE INVENTORY                                    */}
      {/* ============================================================== */}
      {activeTab === "zoho" && (
        <div className="space-y-6">
          {/* Connection Status Banner */}
          <div className="bg-white border border-[#ede6dd] rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  connection?.connected ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                }`}
              >
                {connection?.connected ? <CheckCircle2 size={24} /> : <AlertTriangle size={24} />}
              </div>

              <div>
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold text-lg text-gray-900">
                    {connection?.connected
                      ? `Connected: ${connection.organization?.name || "Zoho Inventory"}`
                      : "Zoho Inventory Disconnected or Setup Required"}
                  </h3>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      connection?.connected
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {connection?.connected ? "Active (India DC)" : "Action Required"}
                  </span>
                </div>

                <p className="text-sm text-gray-500 mt-1">
                  Organization ID:{" "}
                  <code className="bg-gray-100 px-2 py-0.5 rounded text-gray-700 font-mono text-xs">
                    {connection?.organizationId || "60092313722"}
                  </code>
                  {connection?.lastSync && (
                    <span className="ml-3">
                      • Last synced:{" "}
                      <span className="font-medium">
                        {new Date(connection.lastSync.createdAt).toLocaleString()}
                      </span>
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {!connection?.connected && (
                <a
                  href="/api/zoho/auth"
                  className="inline-flex items-center gap-2 bg-[#6b5d52] hover:bg-[#5a4d43] text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition"
                >
                  <ExternalLink size={16} />
                  Authorize Zoho
                </a>
              )}

              <button
                onClick={handleZohoSync}
                disabled={isSyncing}
                className="inline-flex items-center gap-2 bg-[#6b5d52] hover:bg-[#5a4d43] disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition"
              >
                <RefreshCw size={16} className={isSyncing ? "animate-spin" : ""} />
                {isSyncing
                  ? syncProgress?.progress
                    ? `${syncProgress.progress}% Syncing...`
                    : "Syncing..."
                  : "Sync with Zoho Now"}
              </button>
            </div>
          </div>

          {/* Live Sync Progress Card */}
          {(isSyncing || (syncProgress && syncProgress.isRunning)) && (
            <div className="bg-[#faf8f5] border border-[#ddcfc1] rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#6b5d52] text-white flex items-center justify-center shrink-0">
                    <RefreshCw size={16} className="animate-spin" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 text-sm">
                      Zoho Inventory Sync In Progress
                    </h4>
                    <p className="text-xs text-[#6b5d52] font-medium">
                      {syncProgress?.message || "Reconciling stock levels with Zoho..."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <span className="text-xs font-mono font-bold text-[#6b5d52] bg-[#ede6dd] px-2.5 py-1 rounded-lg">
                    {syncProgress?.progress || 10}%
                  </span>
                  <button
                    onClick={handleForceResetSync}
                    title="Unlock if sync appears stuck"
                    className="text-xs text-red-600 hover:text-red-700 underline font-medium"
                  >
                    Force Unlock
                  </button>
                </div>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full bg-[#ede6dd] rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-[#6b5d52] h-2.5 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${Math.max(5, syncProgress?.progress || 10)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-gray-400">
                <span>Parallel catalog retrieval + O(1) in-memory reconciliation</span>
                {syncProgress?.elapsedMs > 0 && (
                  <span>Elapsed: {(syncProgress.elapsedMs / 1000).toFixed(1)}s</span>
                )}
              </div>
            </div>
          )}

          {/* Metric Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-[#ede6dd] shadow-sm">
              <div className="flex items-center justify-between text-gray-500 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Total Products</span>
                <Package size={18} className="text-[#6b5d52]" />
              </div>
              <p className="text-3xl font-extrabold text-gray-900">
                {connection?.stats?.totalProducts || 0}
              </p>
              <p className="text-xs text-gray-400 mt-1">Local catalog size</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#ede6dd] shadow-sm">
              <div className="flex items-center justify-between text-gray-500 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Linked to Zoho</span>
                <CheckCircle2 size={18} className="text-green-600" />
              </div>
              <p className="text-3xl font-extrabold text-green-700">
                {connection?.stats?.mappedProducts || 0}
              </p>
              <p className="text-xs text-green-600 mt-1">Matched via SKU & Product Name</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#ede6dd] shadow-sm">
              <div className="flex items-center justify-between text-gray-500 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Low Stock (&le; 5)</span>
                <AlertTriangle size={18} className="text-amber-600" />
              </div>
              <p className="text-3xl font-extrabold text-amber-700">
                {connection?.stats?.lowStockProducts ?? 0}
              </p>
              <p className="text-xs text-amber-600 mt-1">Needs procurement reorder</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#ede6dd] shadow-sm">
              <div className="flex items-center justify-between text-gray-500 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Out of Stock</span>
                <XCircle size={18} className="text-red-600" />
              </div>
              <p className="text-3xl font-extrabold text-red-600">
                {connection?.stats?.outOfStockProducts || 0}
              </p>
              <p className="text-xs text-red-500 mt-1">Hidden from customers</p>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-[#ede6dd] shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search by Product Name or Item Code / SKU..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6b5d52]"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
              <SlidersHorizontal size={16} className="text-gray-400 shrink-0 ml-1" />
              {[
                { id: "all", label: "All Items" },
                { id: "in_stock", label: "In Stock" },
                { id: "low_stock", label: "Low Stock" },
                { id: "out_of_stock", label: "Out of Stock" },
                { id: "unmapped", label: "Unmapped" },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    setFilter(f.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    filter === f.id
                      ? "bg-[#6b5d52] text-white shadow-sm"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Products & Inventory Table */}
          <div className="bg-white border border-[#ede6dd] rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f9f7f4] text-[#6b5d52] border-b border-[#ede6dd] uppercase text-xs tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Product</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Price / MRP</th>
                    <th className="px-4 py-3.5 text-center">Available Stock</th>
                    <th className="px-4 py-3.5 text-center">Zoho Link</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#ede6dd] text-gray-700">
                  {productsLoading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-400">
                        <RefreshCw className="animate-spin inline-block mr-2" size={20} />
                        Loading inventory...
                      </td>
                    </tr>
                  ) : products.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-400">
                        No products found matching the criteria.
                      </td>
                    </tr>
                  ) : (
                    products.map((p) => {
                      const isLowStock = p.stock > 0 && p.stock <= 5;
                      const isOutOfStock = p.stock <= 0;

                      return (
                        <tr key={p.id} className="hover:bg-[#fefdfb] transition">
                          {/* Name + SKU */}
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden shrink-0 border border-gray-200 relative">
                                <Image
                                  src={p.images?.[0] || "/placeholder.svg"}
                                  alt={p.name}
                                  fill
                                  sizes="40px"
                                  className="object-cover"
                                />
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900 leading-snug line-clamp-1">
                                  {p.name}
                                </p>
                                <p className="text-xs text-gray-500 font-mono mt-0.5">
                                  SKU: <span className="font-bold text-gray-700">{p.itemCode}</span>
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="px-4 py-3.5 text-gray-600 text-xs font-medium">
                            {p.category || "General"}
                          </td>

                          {/* Price */}
                          <td className="px-4 py-3.5 text-xs">
                            <span className="font-bold text-gray-900">₹{p.price}</span>
                            {p.mrp > p.price && (
                              <span className="text-gray-400 line-through ml-1.5 font-normal">
                                ₹{p.mrp}
                              </span>
                            )}
                          </td>

                          {/* Available Stock */}
                          <td className="px-4 py-3.5 text-center">
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                                isOutOfStock
                                  ? "bg-red-100 text-red-700"
                                  : isLowStock
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-green-100 text-green-800"
                              }`}
                            >
                              {p.stock} units
                            </span>
                          </td>

                          {/* Zoho Status */}
                          <td className="px-4 py-3.5 text-center">
                            {p.zohoItemId ? (
                              <span
                                title={`Zoho Item ID: ${p.zohoItemId}`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200"
                              >
                                <CheckCircle2 size={12} />
                                Linked
                              </span>
                            ) : (
                              <span
                                title="No Zoho item_id linked. Sync will match on SKU."
                                className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200"
                              >
                                <AlertTriangle size={12} />
                                Unmapped
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-3.5 text-right">
                            <button
                              onClick={() => {
                                setAdjustModalProduct(p);
                                setAdjustQty("");
                                setAdjustNotes("");
                              }}
                              className="text-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-700 hover:bg-[#6b5d52] hover:text-white hover:border-[#6b5d52] transition font-medium"
                            >
                              Adjust Stock
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3.5 bg-[#f9f7f4] border-t border-[#ede6dd] text-xs text-gray-600">
                <span>
                  Showing {products.length} of {totalCount} items
                </span>

                <div className="flex items-center gap-2">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-3 py-1 border border-gray-300 rounded-md bg-white disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="font-semibold text-gray-900">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1 border border-gray-300 rounded-md bg-white disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sync History Logs Card */}
          {syncHistory.length > 0 && (
            <div className="bg-white border border-[#ede6dd] rounded-2xl p-5 shadow-sm">
              <h3 className="font-semibold text-sm text-[#6b5d52] uppercase tracking-wider mb-3 flex items-center gap-2">
                <Clock size={16} />
                Recent Zoho Synchronization History
              </h3>

              <div className="divide-y divide-gray-100 text-xs">
                {syncHistory.map((log) => (
                  <div key={log.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <span
                        className={`font-semibold mr-2 ${
                          log.status === "SUCCESS" ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {log.syncType}: {log.status}
                      </span>
                      <span className="text-gray-500">
                        Processed {log.itemsProcessed} items ({log.itemsUpdated} updated)
                      </span>
                    </div>

                    <span className="text-gray-400 font-mono">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: LEGACY EXCEL UPLOAD (RETAINED FOR WORKFLOW CONTINUITY)   */}
      {/* ============================================================== */}
      {activeTab === "excel" && (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800">
            <span className="font-bold">Notice:</span> Zoho Inventory is now your primary source of
            truth. This Excel import tool is preserved for legacy batch file imports or offline
            supplier updates.
          </div>

          <UploadZone file={file} setFile={setFile} />

          {file && (
            <div className="mt-6">
              <SelectedFileCard
                file={file}
                onPreview={handleExcelPreview}
                syncExisting={syncExisting}
                setSyncExisting={setSyncExisting}
                importNew={importNew}
                setImportNew={setImportNew}
                loading={previewLoading}
              />
            </div>
          )}

          {preview && !excelSyncing && !result && (
            <div className="mt-8">
              <PreviewCard
                preview={preview}
                onSync={handleExcelSync}
                loading={excelSyncing}
                syncExisting={syncExisting}
                importNew={importNew}
              />
            </div>
          )}

          {excelSyncing && (
            <div className="mt-8">
              <ProgressCard progress={excelProgress} currentStep={excelCurrentStep} />
            </div>
          )}

          {result && (
            <div className="mt-8">
              <ResultCard result={result} />
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: MANUAL STOCK ADJUSTMENT (ROUTED VIA ZOHO INVENTORY)     */}
      {/* ============================================================== */}
      {adjustModalProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900">Adjust Inventory Stock</h3>
            <p className="text-xs text-gray-500 mt-1">
              Directly records a quantity adjustment in Zoho Inventory and updates local website stock.
            </p>

            <div className="bg-gray-50 rounded-xl p-3 my-4 border border-gray-200 text-xs">
              <p className="font-semibold text-gray-900">{adjustModalProduct.name}</p>
              <div className="flex items-center justify-between text-gray-600 mt-1">
                <span>
                  SKU: <strong className="font-mono">{adjustModalProduct.itemCode}</strong>
                </span>
                <span>
                  Current Stock: <strong>{adjustModalProduct.stock} units</strong>
                </span>
              </div>
            </div>

            <form onSubmit={handleAdjustmentSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Stock Adjustment (+ / -)
                </label>
                <input
                  type="number"
                  required
                  placeholder="e.g. +10 to add, -2 for damage"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6b5d52]"
                />
                <span className="text-[11px] text-gray-400">
                  New resulting stock:{" "}
                  <strong>
                    {Math.max(
                      0,
                      Number(adjustModalProduct.stock) + (Number(adjustQty) || 0)
                    )}
                  </strong>{" "}
                  units
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Reason for Adjustment
                </label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#6b5d52]"
                >
                  <option value="Physical Count Correction">Physical Count Correction</option>
                  <option value="Damaged / Spoiled Goods">Damaged / Spoiled Goods</option>
                  <option value="Procurement / Purchase Receipt">Procurement / Purchase Receipt</option>
                  <option value="Customer Return Restock">Customer Return Restock</option>
                  <option value="Wastage / Shrinkage">Wastage / Shrinkage</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Internal Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Optional reference note"
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6b5d52]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setAdjustModalProduct(null)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustSubmitting}
                  className="px-5 py-2 bg-[#6b5d52] text-white rounded-xl text-sm font-semibold hover:bg-[#5a4d43] disabled:opacity-50"
                >
                  {adjustSubmitting ? "Updating..." : "Commit Adjustment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
