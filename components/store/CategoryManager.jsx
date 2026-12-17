"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useImagePreview } from "@/lib/useImagePreview";
import Image from "next/image";
import { categoryPhotoSources } from "@/lib/catalog/categoryPhotos";
import CategoryPhoto from "@/components/mobile/CategoryPhoto";
import {
  LayoutGrid,
  Plus,
  RefreshCw,
  Trash2,
  Edit2,
  Check,
  X,
} from "lucide-react";

const PARENT_SECTIONS = [
  "Grocery & Kitchen",
  "Snacks & Drinks",
  "Beauty & Personal Care",
  "Household & Lifestyle",
];

const PASTEL_COLORS = [
  { name: "Soft Green", hex: "#f0fdf4" },
  { name: "Soft Yellow", hex: "#fef9c3" },
  { name: "Soft Orange", hex: "#ffedd5" },
  { name: "Soft Pink", hex: "#fdf2f8" },
  { name: "Soft Blue", hex: "#eff6ff" },
  { name: "Soft Cyan", hex: "#ecfeff" },
  { name: "Soft Purple", hex: "#faf5ff" },
  { name: "Soft Gray", hex: "#f8fafc" },
];

function CategoryImageInput({ form, setForm, hasArtwork = false }) {
  const preview = useImagePreview(form.file);
  return (
    <div className="space-y-2">
      {preview && <Image src={preview} width={160} height={100} alt="Selected category image" className="h-20 w-full object-contain" />}
      <label className="block text-xs font-semibold">
        Upload category image
        <input type="file" accept="image/*" className="mt-1 block w-full text-xs"
          onChange={e => {
            const file = e.target.files[0];
            if (file) setForm(prev => ({ ...prev, file }));
            e.target.value = "";
          }} />
      </label>
      {(form.file || form.image || (hasArtwork && form.image !== "")) && <button type="button" className="text-xs text-red-700"
        onClick={() => setForm(prev => ({ ...prev, image: "", file: null }))}>Remove image</button>}
    </div>
  );
}

function categoryForm(values) {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value != null) form.append(key, value);
  }
  return form;
}

export default function CategoryManager() {
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeSectionFilter, setActiveSectionFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCat, setNewCat] = useState({
    name: "",
    slug: "",
    parentSection: "Grocery & Kitchen",
    image: null,
    bgColor: "#f0fdf4",
    order: 1,
  });

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get("/api/store/categories");
      setCategories(data.categories || []);
    } catch (err) {
      toast.error("Failed to fetch categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleEditClick = (cat) => {
    setEditingId(cat.id);
    setEditForm({
      name: cat.name,
      image: cat.image,
      bgColor: cat.bgColor || "#f0fdf4",
      parentSection: cat.parentSection || "Grocery & Kitchen",
      order: cat.order || 0,
    });
  };

  const handleSaveEdit = async (id) => {
    setSaving(true);
    try {
      const { data } = await axios.put("/api/store/categories", categoryForm({ ...editForm, id }));

      if (data.success) {
        toast.success("Category card updated!");
        setEditingId(null);
        fetchCategories();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update category");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCat.name.trim()) return toast.error("Category name required");

    setSaving(true);
    try {
      const { data } = await axios.post("/api/store/categories", categoryForm(newCat));

      if (data.success) {
        toast.success("Category created!");
        setShowAddModal(false);
        setNewCat({
          name: "",
          slug: "",
          parentSection: "Grocery & Kitchen",
          image: null,
          bgColor: "#f0fdf4",
          order: 1,
        });
        fetchCategories();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to create category");
    } finally {
      setSaving(false);
    }
  };

  async function deleteCategory(category) {
    if (!window.confirm("Delete “" + category.name + "” from the category options? Existing products keep their labels.")) return;
    setSaving(true);
    try {
      await axios.delete("/api/store/categories", { params: { id: category.id } });
      await fetchCategories();
      toast.success("Category deleted");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to delete category");
    } finally {
      setSaving(false);
    }
  }

  const filteredCategories =
    activeSectionFilter === "all"
      ? categories
      : categories.filter((c) => c.parentSection === activeSectionFilter);

  return (

      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6 font-sans">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#ede6dd] shadow-2xs">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0a6c3d] bg-green-50 px-2.5 py-1 rounded-full w-fit">
              <LayoutGrid size={14} />
              <span>4-Column Quick-Commerce Grid</span>
            </div>
            <h1 className="text-2xl font-black text-gray-900 mt-1">
              Category Discovery Manager
            </h1>
            <p className="text-sm text-gray-500">
              Configure 4-column category discovery cards, images, titles, and pastel background colors.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchCategories}
              disabled={loading}
              className="p-2.5 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition"
              title="Refresh"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>

            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 bg-[#0a6c3d] hover:bg-[#085531] text-white px-4 py-2.5 rounded-xl font-bold text-sm shadow-sm transition active:scale-95"
            >
              <Plus size={16} />
              <span>Add Category Card</span>
            </button>
          </div>
        </div>

        {/* Section Tabs Filter */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setActiveSectionFilter("all")}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
              activeSectionFilter === "all"
                ? "bg-[#0a6c3d] text-white shadow-xs"
                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            All Categories ({categories.length})
          </button>

          {PARENT_SECTIONS.map((sec) => (
            <button
              key={sec}
              onClick={() => setActiveSectionFilter(sec)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                activeSectionFilter === sec
                  ? "bg-[#0a6c3d] text-white shadow-xs"
                  : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {sec} ({categories.filter((c) => c.parentSection === sec).length})
            </button>
          ))}
        </div>

        {/* Category Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {loading ? (
            <div className="col-span-full py-16 text-center text-gray-400 font-medium">
              Loading category cards...
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="col-span-full py-16 text-center text-gray-500">
              No categories configured for this section.
            </div>
          ) : (
            filteredCategories.map((cat) => {
              const isEditing = editingId === cat.id;

              return (
                <div
                  key={cat.id || cat.slug}
                  className="bg-white rounded-2xl border border-gray-200 p-3 shadow-2xs flex flex-col justify-between hover:shadow-md transition"
                >
                  {/* Card Visual Preview */}
                  <div
                    className="w-full aspect-square rounded-xl p-2 flex items-center justify-center relative border border-gray-100 overflow-hidden"
                    style={{ backgroundColor: isEditing ? editForm.bgColor : cat.bgColor || "#f0fdf4" }}
                  >
                    <CategoryPhoto category={isEditing ? { ...cat, image: editForm.image } : cat} className="h-full w-full object-contain" />

                    {cat.itemCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 bg-black/60 backdrop-blur-xs text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                        {cat.itemCount} items
                      </span>
                    )}
                  </div>

                  {/* Details or Edit Form */}
                  <div className="mt-3 flex-1 flex flex-col justify-between">
                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editForm.name}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          className="w-full text-xs font-bold border border-gray-200 rounded-lg p-1.5 outline-none focus:border-[#0a6c3d]"
                          placeholder="Category Name"
                        />

                        <input
                          type="text"
                          value={editForm.image || ""}
                          onChange={(e) => setEditForm({ ...editForm, image: e.target.value, file: null })}
                          className="w-full text-[11px] border border-gray-200 rounded-lg p-1.5 outline-none text-gray-600"
                          placeholder="Image URL"
                        />

                        <CategoryImageInput form={editForm} setForm={setEditForm} hasArtwork={Boolean(categoryPhotoSources(cat).src)} />
                        <select
                          value={editForm.parentSection}
                          onChange={(e) => setEditForm({ ...editForm, parentSection: e.target.value })}
                          className="w-full text-[11px] border border-gray-200 rounded-lg p-1.5 bg-white text-gray-700"
                        >
                          {PARENT_SECTIONS.map((sec) => (
                            <option key={sec} value={sec}>
                              {sec}
                            </option>
                          ))}
                        </select>

                        {/* Color Selector */}
                        <div className="flex gap-1.5 flex-wrap pt-1">
                          {PASTEL_COLORS.map((c) => (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => setEditForm({ ...editForm, bgColor: c.hex })}
                              className={`w-5 h-5 rounded-full border transition ${
                                editForm.bgColor === c.hex
                                  ? "ring-2 ring-[#0a6c3d] scale-110"
                                  : "border-gray-300"
                              }`}
                              style={{ backgroundColor: c.hex }}
                              title={c.name}
                            />
                          ))}
                        </div>

                        {/* Save / Cancel buttons */}
                        <div className="flex gap-2 pt-2">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleSaveEdit(cat.id)}
                            className="flex-1 bg-[#0a6c3d] text-white text-[11px] font-bold py-1.5 rounded-lg flex items-center justify-center gap-1 shadow-2xs"
                          >
                            <Check size={12} />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 block truncate">
                            {cat.parentSection}
                          </span>
                          <h4 className="text-xs font-bold text-gray-900 leading-tight mt-0.5 line-clamp-2">
                            {cat.name}
                          </h4>
                        </div>

                        <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between">
                          <span className="text-[10px] font-mono text-gray-400">
                            /{cat.slug}
                          </span>

                          {cat.canManage && <div className="flex gap-1">
                          <button type="button" disabled={saving} aria-label={"Delete " + cat.name}
                            onClick={() => deleteCategory(cat)} className="rounded-lg p-1.5 text-red-700">
                            <Trash2 size={14} />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleEditClick(cat)}
                            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 transition"
                            title="Edit Category Card"
                          >
                            <Edit2 size={13} />
                          </button></div>}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Add Category Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="max-h-[90dvh] overflow-y-auto bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h3 className="text-lg font-black text-gray-900">Add New Category Card</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateCategory} className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newCat.name}
                    onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                    placeholder="e.g. Atta, Dal & Rice"
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-[#0a6c3d]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">
                    Parent Section
                  </label>
                  <select
                    value={newCat.parentSection}
                    onChange={(e) => setNewCat({ ...newCat, parentSection: e.target.value })}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white"
                  >
                    {PARENT_SECTIONS.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">
                    Image URL
                  </label>
                  <input
                    type="text"
                    value={newCat.image || ""}
                    onChange={(e) => setNewCat({ ...newCat, image: e.target.value, file: null })}
                    placeholder="https://ik.imagekit.io/..."
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-[#0a6c3d]"
                  />
                </div>

                <CategoryImageInput form={newCat} setForm={setNewCat} />

                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">
                    Card Background Pastel Color
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {PASTEL_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setNewCat({ ...newCat, bgColor: c.hex })}
                        className={`w-7 h-7 rounded-full border transition ${
                          newCat.bgColor === c.hex ? "ring-2 ring-[#0a6c3d] scale-110" : "border-gray-300"
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-2.5 rounded-xl bg-[#0a6c3d] hover:bg-[#085531] text-white text-sm font-bold shadow-sm"
                  >
                    Create Card
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

  );
}

