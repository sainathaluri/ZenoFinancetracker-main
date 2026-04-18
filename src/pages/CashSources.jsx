import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cashSourcesApi } from "../api/cashApi";
import { Plus, Pencil, Trash2, Check, X, Database } from "lucide-react";

export default function CashSources() {
  const qc = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [formError, setFormError] = useState("");

  const { data: sources = [], isLoading } = useQuery({
    queryKey: ["cash-sources"],
    queryFn: () => cashSourcesApi.getAll(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => cashSourcesApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cash-sources"] });
      resetForm();
    },
    onError: (err) => setFormError(err.response?.data?.detail || "Failed to save"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => cashSourcesApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cash-sources"] });
      resetForm();
    },
    onError: (err) => setFormError(err.response?.data?.detail || "Failed to save"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => cashSourcesApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cash-sources"] }),
  });

  const resetForm = () => {
    setForm({ name: "", description: "" });
    setFormError("");
    setShowForm(false);
    setEditingId(null);
  };

  const startEdit = (src) => {
    setEditingId(src.id);
    setForm({ name: src.name, description: src.description ?? "" });
    setFormError("");
    setShowForm(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.name.trim()) {
      setFormError("Cash source name is required");
      return;
    }
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
    };
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id) => {
    if (window.confirm("Delete this cash source?")) deleteMutation.mutate(id);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300";

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Cash Sources</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage the business sources used in cash transactions
          </p>
        </div>
        {!showForm && !editingId && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            <Plus size={15} /> Add Source
          </button>
        )}
      </div>

      {/* Add form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h2 className="font-semibold text-gray-700 mb-4">New Cash Source</h2>
          {formError && (
            <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-3 py-2 mb-3 text-sm">
              {formError}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cash Source Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Main Street Store"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <input
                type="text"
                placeholder="Optional description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={isPending}
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition disabled:opacity-60"
              >
                <Check size={14} /> Save
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="flex items-center gap-1.5 border border-gray-300 hover:bg-gray-50 text-gray-600 px-4 py-2 rounded-lg text-sm font-medium transition"
              >
                <X size={14} /> Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="text-center py-10 text-gray-400">Loading...</div>
      ) : sources.length === 0 && !showForm ? (
        <div className="text-center py-16 text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
          <Database size={40} className="mx-auto mb-3 opacity-40" />
          <p className="font-medium">No cash sources yet</p>
          <p className="text-sm mt-1">Add your first cash source to get started.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-left text-gray-600 text-xs uppercase tracking-wide">
                <th className="px-5 py-3">Cash Source Name</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((src) =>
                editingId === src.id ? (
                  <tr key={src.id} className="border-b border-gray-100 bg-blue-50">
                    <td className="px-5 py-3">
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className={inputClass}
                        autoFocus
                      />
                      {formError && (
                        <p className="text-xs text-red-500 mt-1">{formError}</p>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <input
                        type="text"
                        value={form.description}
                        onChange={(e) =>
                          setForm({ ...form, description: e.target.value })
                        }
                        className={inputClass}
                        placeholder="Optional"
                      />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={handleSubmit}
                          disabled={isPending}
                          className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700 text-xs font-medium"
                        >
                          <Check size={14} /> Save
                        </button>
                        <button
                          onClick={resetForm}
                          className="flex items-center gap-1 text-gray-400 hover:text-gray-600 text-xs"
                        >
                          <X size={14} /> Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr
                    key={src.id}
                    className="border-b last:border-0 border-gray-100 hover:bg-gray-50 transition"
                  >
                    <td className="px-5 py-3 font-medium text-gray-800">{src.name}</td>
                    <td className="px-5 py-3 text-gray-500">{src.description ?? "—"}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => startEdit(src)}
                          className="text-gray-400 hover:text-blue-500 transition"
                          title="Edit"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(src.id)}
                          className="text-gray-400 hover:text-red-500 transition"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
