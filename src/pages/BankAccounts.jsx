import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bankAccountsApi } from "../api/cashApi";
import { useCompany } from "../contexts/CompanyContext";
import { Plus, Pencil, Trash2, Check, X, CreditCard, Building2 } from "lucide-react";
import SearchableSelect from "../components/SearchableSelect";

const TYPE_COLORS = {
  Checking: "bg-blue-100 text-blue-700",
  Savings: "bg-green-100 text-green-700",
  "Credit Card": "bg-purple-100 text-purple-700",
};

const TypeBadge = ({ type }) => (
  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${TYPE_COLORS[type] ?? "bg-gray-100 text-gray-600"}`}>
    {type}
  </span>
);

export default function BankAccounts() {
  const { selectedCompany } = useCompany();
  const qc = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ account_name: "", account_type: "Checking" });
  const [formError, setFormError] = useState("");

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ["bank-accounts", selectedCompany],
    queryFn: () => bankAccountsApi.getAll(selectedCompany ? { company_id: selectedCompany } : {}),
    enabled: !!selectedCompany,
  });

  const createMutation = useMutation({
    mutationFn: (data) => bankAccountsApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["bank-accounts"] }); resetForm(); },
    onError: (err) => setFormError(err.response?.data?.detail || "Failed to save"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => bankAccountsApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["bank-accounts"] }); resetForm(); },
    onError: (err) => setFormError(err.response?.data?.detail || "Failed to save"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => bankAccountsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bank-accounts"] }),
  });

  const resetForm = () => {
    setForm({ account_name: "", account_type: "Checking" });
    setFormError("");
    setShowForm(false);
    setEditingId(null);
  };

  const startEdit = (acct) => {
    setEditingId(acct.id);
    setForm({ account_name: acct.account_name, account_type: acct.account_type });
    setFormError("");
    setShowForm(false);
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    setFormError("");
    if (!form.account_name.trim()) { setFormError("Account name is required"); return; }
    const payload = { ...form, account_name: form.account_name.trim(), company_id: selectedCompany || null };
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id) => {
    if (window.confirm("Delete this bank account?")) deleteMutation.mutate(id);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300";

  if (!selectedCompany) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-400">
        <Building2 size={48} className="mb-4 opacity-40" />
        <p className="font-medium text-lg">Please select a company</p>
        <p className="text-sm mt-1">Bank accounts are linked to a specific company.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Bank Accounts</h1>
          <p className="text-sm text-gray-500 mt-1">Manage accounts for the selected company</p>
        </div>
        {!showForm && !editingId && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            <Plus size={15} /> Add Account
          </button>
        )}
      </div>

      {/* Add form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h2 className="font-semibold text-gray-700 mb-4">New Bank Account</h2>
          {formError && (
            <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-3 py-2 mb-3 text-sm">{formError}</div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Account Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Chase Business Checking"
                value={form.account_name}
                onChange={(e) => setForm({ ...form, account_name: e.target.value })}
                className={inputClass}
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Account Type</label>
              <div className="flex rounded-lg overflow-hidden border border-gray-200">
                {["Checking", "Savings", "Credit Card"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm({ ...form, account_type: t })}
                    className={`flex-1 py-2 text-sm font-medium transition ${
                      form.account_type === t ? "bg-blue-600 text-white" : "bg-white text-gray-500 hover:bg-gray-50"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button type="submit" disabled={isPending}
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition disabled:opacity-60">
                <Check size={14} /> Save
              </button>
              <button type="button" onClick={resetForm}
                className="flex items-center gap-1.5 border border-gray-300 hover:bg-gray-50 text-gray-600 px-4 py-2 rounded-lg text-sm font-medium transition">
                <X size={14} /> Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="text-center py-10 text-gray-400">Loading...</div>
      ) : accounts.length === 0 && !showForm ? (
        <div className="text-center py-16 text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
          <CreditCard size={40} className="mx-auto mb-3 opacity-40" />
          <p className="font-medium">No bank accounts yet</p>
          <p className="text-sm mt-1">Add your first account to get started.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-left text-gray-600 text-xs uppercase tracking-wide">
                <th className="px-5 py-3">Account Name</th>
                <th className="px-5 py-3">Account Type</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((acct) =>
                editingId === acct.id ? (
                  <tr key={acct.id} className="border-b border-gray-100 bg-blue-50">
                    <td className="px-5 py-3">
                      <input
                        type="text"
                        value={form.account_name}
                        onChange={(e) => setForm({ ...form, account_name: e.target.value })}
                        className={inputClass}
                        autoFocus
                      />
                      {formError && <p className="text-xs text-red-500 mt-1">{formError}</p>}
                    </td>
                    <td className="px-5 py-3">
                      <SearchableSelect
                        value={form.account_type}
                        onChange={(val) => setForm({ ...form, account_type: val })}
                        options={[
                          { value: "Checking", label: "Checking" },
                          { value: "Savings", label: "Savings" },
                          { value: "Credit Card", label: "Credit Card" },
                        ]}
                        className="w-full"
                      />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={handleSubmit} disabled={isPending}
                          className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700 text-xs font-medium">
                          <Check size={14} /> Save
                        </button>
                        <button onClick={resetForm}
                          className="flex items-center gap-1 text-gray-400 hover:text-gray-600 text-xs">
                          <X size={14} /> Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={acct.id} className="border-b last:border-0 border-gray-100 hover:bg-gray-50 transition">
                    <td className="px-5 py-3 font-medium text-gray-800">{acct.account_name}</td>
                    <td className="px-5 py-3"><TypeBadge type={acct.account_type} /></td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => startEdit(acct)}
                          className="text-gray-400 hover:text-blue-500 transition" title="Edit">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => handleDelete(acct.id)}
                          className="text-gray-400 hover:text-red-500 transition" title="Delete">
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
