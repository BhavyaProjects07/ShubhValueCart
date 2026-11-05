"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  Smartphone,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Save,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  LayoutGrid,
  Image as ImageIcon,
  Flame,
  Layers,
} from "lucide-react";

export default function MobileHomeManager() {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("sections");

  const fetchSections = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get("/api/mobile/sections");
      if (data.success) {
        setSections(data.sections || []);
      }
    } catch (err) {
      toast.error("Failed to fetch mobile sections");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSections();
  }, []);

  const handleToggle = (id) => {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s))
    );
  };

  const handleMove = (index, direction) => {
    const newSections = [...sections];
    const targetIndex = direction === "up" ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= newSections.length) return;

    const temp = newSections[index];
    newSections[index] = newSections[targetIndex];
    newSections[targetIndex] = temp;

    // Re-assign order indices
    const updated = newSections.map((sec, idx) => ({
      ...sec,
      order: idx + 1,
    }));

    setSections(updated);
  };

  const handleTitleChange = (id, newTitle) => {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title: newTitle } : s))
    );
  };

  const handleSubtitleChange = (id, newSubtitle) => {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, subtitle: newSubtitle } : s))
    );
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      const { data } = await axios.post("/api/mobile/sections", {
        action: "reorder_sections",
        sections: sections.map((s, idx) => ({
          id: s.id,
          order: idx + 1,
          isActive: s.isActive,
          title: s.title,
          subtitle: s.subtitle,
        })),
      });

      if (data.success) {
        toast.success("Mobile homepage configuration saved!");
        fetchSections();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to save configuration");
    } finally {
      setSaving(false);
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "HERO_BANNER":
        return <ImageIcon size={18} className="text-blue-600" />;
      case "CATEGORY_GRID":
        return <LayoutGrid size={18} className="text-emerald-600" />;
      case "PRODUCT_COLLECTION":
        return <Flame size={18} className="text-amber-600" />;
      case "LATEST_FEED":
        return <Sparkles size={18} className="text-purple-600" />;
      default:
        return <Layers size={18} className="text-gray-600" />;
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6 font-sans">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#ede6dd] shadow-2xs">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0a6c3d] bg-green-50 px-2.5 py-1 rounded-full w-fit">
              <Smartphone size={14} />
              <span>Mobile Storefront Control</span>
            </div>
            <h1 className="text-2xl font-black text-gray-900 mt-1">
              Mobile Homepage Manager
            </h1>
            <p className="text-sm text-gray-500">
              Customize section ordering, visibility, and titles on the Blinkit & Flipkart inspired mobile app.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchSections}
              disabled={loading}
              className="p-2.5 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition"
              title="Refresh"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>

            <button
              onClick={handleSaveAll}
              disabled={saving || loading}
              className="inline-flex items-center gap-2 bg-[#0a6c3d] hover:bg-[#085531] text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition active:scale-95 disabled:opacity-50"
            >
              <Save size={16} />
              <span>{saving ? "Saving Changes..." : "Publish to Mobile"}</span>
            </button>
          </div>
        </div>

        {/* Section List & Live Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls Column (2/3) */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 px-1">
              Homepage Feed Sections ({sections.length})
            </h2>

            {loading ? (
              <div className="p-12 text-center text-gray-400 font-medium bg-white rounded-2xl border border-gray-200">
                Loading sections...
              </div>
            ) : sections.length === 0 ? (
              <div className="p-8 text-center text-gray-500 bg-white rounded-2xl border border-gray-200">
                No sections found.
              </div>
            ) : (
              sections.map((section, index) => (
                <div
                  key={section.id}
                  className={`bg-white rounded-2xl border transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    section.isActive
                      ? "border-gray-200 shadow-2xs"
                      : "border-gray-200/60 bg-gray-50/70 opacity-60"
                  }`}
                >
                  {/* Left info & inputs */}
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center shrink-0">
                      {getTypeIcon(section.type)}
                    </div>

                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-gray-400">
                          #{index + 1}
                        </span>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                          {section.type.replace("_", " ")}
                        </span>
                      </div>

                      <input
                        type="text"
                        value={section.title}
                        onChange={(e) => handleTitleChange(section.id, e.target.value)}
                        className="text-base font-bold text-gray-900 border-b border-transparent hover:border-gray-300 focus:border-[#0a6c3d] outline-none w-full bg-transparent transition"
                        placeholder="Section Title"
                      />

                      <input
                        type="text"
                        value={section.subtitle || ""}
                        onChange={(e) => handleSubtitleChange(section.id, e.target.value)}
                        className="text-xs text-gray-500 border-b border-transparent hover:border-gray-300 focus:border-[#0a6c3d] outline-none w-full bg-transparent transition"
                        placeholder="Subtitle description (optional)"
                      />
                    </div>
                  </div>

                  {/* Actions & Ordering */}
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    {/* Toggle Visibility */}
                    <button
                      type="button"
                      onClick={() => handleToggle(section.id)}
                      className={`p-2 rounded-xl border transition ${
                        section.isActive
                          ? "bg-green-50 text-[#0a6c3d] border-green-200"
                          : "bg-gray-100 text-gray-400 border-gray-200"
                      }`}
                      title={section.isActive ? "Visible on Mobile" : "Hidden"}
                    >
                      {section.isActive ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>

                    {/* Move Up */}
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMove(index, "up")}
                      className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:pointer-events-none transition"
                      title="Move Up"
                    >
                      <ArrowUp size={16} />
                    </button>

                    {/* Move Down */}
                    <button
                      type="button"
                      disabled={index === sections.length - 1}
                      onClick={() => handleMove(index, "down")}
                      className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:pointer-events-none transition"
                      title="Move Down"
                    >
                      <ArrowDown size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Quick-Commerce Preview Guide (1/3) */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 px-1">
              Mobile App Layout Summary
            </h2>

            <div className="bg-white rounded-3xl border border-[#ede6dd] p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100 text-[#0a6c3d] font-bold text-sm">
                <CheckCircle2 size={18} />
                <span>Quick-Commerce Structure</span>
              </div>

              <div className="space-y-2 text-xs text-gray-600">
                <div className="p-2.5 rounded-xl bg-green-50/60 border border-green-100 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#0a6c3d] text-white flex items-center justify-center font-bold text-[10px]">1</span>
                  <span><strong>Header:</strong> Delivery time in 10-15m + address picker</span>
                </div>

                <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[10px]">2</span>
                  <span><strong>Category Bar:</strong> Sticky horizontal pills</span>
                </div>

                <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-100 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold text-[10px]">3</span>
                  <span><strong>Hero Banners:</strong> Touch-swipe carousel</span>
                </div>

                <div className="p-2.5 rounded-xl bg-purple-50/60 border border-purple-100 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-[10px]">4</span>
                  <span><strong>Category Grids:</strong> 4-column quick-commerce cards</span>
                </div>

                <div className="p-2.5 rounded-xl bg-orange-50/60 border border-orange-100 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-[10px]">5</span>
                  <span><strong>Collections:</strong> Best Sellers & Hot Deals</span>
                </div>

                <div className="p-2.5 rounded-xl bg-rose-50/60 border border-rose-100 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center font-bold text-[10px]">6</span>
                  <span><strong>Latest Arrivals:</strong> 3-column infinite feed (capped at 500)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

