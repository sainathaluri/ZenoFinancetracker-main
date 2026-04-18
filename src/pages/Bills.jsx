import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { billsApi } from "../api/cashApi";
import { useCompany } from "../contexts/CompanyContext";
import { useApi } from "../hooks/useApi";
import {
  Plus, Pencil, Trash2, Paperclip, X, Check,
  AlertCircle, Building2, FileText, ChevronDown,
} from "lucide-react";
import SearchableSelect from "../components/SearchableSelect";

const fmt = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n ?? 0);

const STATUS_COLORS = {
  pending: "bg-yellow-100 text-yellow-700",
  paid: "bg-green-100 text-green-700",
};

const today = () => new Date().toISOString().slice(0, 10);

const emptyLine = () => ({ transaction_category_id: "", description: "", amount: "" });

const emptyForm = () => ({
  bill_no: "",
  bill_date: today(),
  due_date: "",
  status: "pending",
  line_items: [emptyLine()],
});

export default function Bills() {
  const { selectedCompany } = useCompany();
  const { API_URL } = useApi();
  const qc = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [formError, setFormError] = useState("");
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [expandedBill, setExpandedBill] = useState(null);

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ["bills", selectedCompany],
    queryFn: () => billsApi.getAll(selectedCompany ? { company_id: selectedCompany } : {}),
    enabled: !!selectedCompany,
  });

  const { data: cats = [] } = useQuery({
    queryKey: ["transaction-categories", selectedCompany],
    queryFn: async () => {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${API_URL}/api/transaction-categories/?company_id=${selectedCompany}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return res.json();
    },
    enabled: !!selectedCompany,
  });

  const createMutation = useMutation({
    mutationFn: (data) => billsApi.create(data),
    onSuccess: async (bill) => {
      if (attachmentFile) {
        await billsApi.uploadAttachment(bill.id, attachmentFile).catch(() => {});
        qc.invalidateQueries({ queryKey: ["bills"] });
      } else {
        qc.invalidateQueries({ queryKey: ["bills"] });
      }
      resetForm();
    },
    onError: (err) => setFormError(err.response?.data?.detail || "Failed to save bill"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => billsApi.update(id, data),
    onSuccess: async (bill) => {
      if (attachmentFile) {
        await billsApi.uploadAttachment(bill.id, attachmentFile).catch(() => {});
        qc.invalidateQueries({ queryKey: ["bills"] });
      } else {
        qc.invalidateQueries({ queryKey: ["bills"] });
      }
      resetForm();
    },
    onError: (err) => setFormError(err.response?.data?.detail || "Failed to save bill"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => billsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bills"] }),
  });

  const resetForm = () => {
    setForm(emptyForm());
    setFormError("");
    setShowForm(false);
    setEditingId(null);
    setAttachmentFile(null);
  };

  const startEdit = (bill) => {
    setEditingId(bill.id);
    setForm({
      bill_no: bill.bill_no ?? "",
      bill_date: bill.bill_date ?? today(),
      due_date: bill.due_date ?? "",
      status: bill.status ?? "pending",
      line_items:
        bill.line_items && bill.line_items.length > 0
          ? bill.line_items.map((li) => ({
              transaction_category_id: li.transaction_category_id ?? "",
              description: li.description ?? "",
              amount: li.amount ?? "",
            }))
          : [emptyLine()],
    });
    setAttachmentFile(null);
    setFormError("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (id) => {
    if (window.confirm("Delete this bill?")) deleteMutation.mutate(id);
  };

  // Line item helpers
  const updateLine = (idx, field, value) => {
    const lines = form.line_items.map((li, i) =>
      i === idx ? { ...li, [field]: value } : li
    );
    setForm({ ...form, line_items: lines });
  };

  const addLine = () =>
    setForm({ ...form, line_items: [...form.line_items, emptyLine()] });

  const removeLine = (idx) => {
    if (form.line_items.length === 1) return; // keep at least one
    setForm({ ...form, line_items: form.line_items.filter((_, i) => i !== idx) });
  };

  const lineTotal = form.line_items.reduce(
    (sum, li) => sum + (parseFloat(li.amount) || 0),
    0
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.bill_date) { setFormError("Bill date is required"); return; }
    const hasValidLine = form.line_items.some(
      (li) => parseFloat(li.amount) > 0
    );
    if (!hasValidLine) { setFormError("Add at least one line item with an amount"); return; }

    const payload = {
      bill_no: form.bill_no || null,
      bill_date: form.bill_date,
      due_date: form.due_date || null,
      status: form.status,
      company_id: selectedCompany,
      line_items: form.line_items
        .filter((li) => parseFloat(li.amount) > 0)
        .map((li) => ({
          transaction_category_id: li.transaction_category_id
            ? parseInt(li.transaction_category_id)
            : null,
          description: li.description || null,
          amount: parseFloat(li.amount),
        })),
    };

    if (editingId) {
      updateMutation.mutate({ id: editingId, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300";

  const isOverdue = (bill) =>
    bill.due_date && bill.status !== "paid" && new Date(bill.due_date) < new Date();

  const billTotal = (bill) =>
    bill.line_items && bill.line_items.length > 0
      ? bill.line_items.reduce((s, li) => s + (li.amount || 0), 0)
      : bill.amount || 0;

  if (!selectedCompany) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-400">
        <Building2 size={48} className="mb-4 opacity-40" />
        <p className="font-medium text-lg">Please select a company</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Bills</h1>
          <p className="text-sm text-gray-500 mt-1">Track and manage bills for the selected company</p>
        </div>
        {!showForm && (
          <button
            onClick={() => { setEditingId(null); setForm(emptyForm()); setShowForm(true); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            <Plus size={15} /> New Bill
          </button>
        )}
      </div>

      {/* ── Bill Form ── */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-gray-700 text-lg">
              {editingId ? "Edit Bill" : "New Bill"}
            </h2>
            <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
              <X size={18} />
            </button>
          </div>

          {formError && (
            <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-3 py-2 mb-4 text-sm">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Header fields */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                  Bill No.
                </label>
                <input
                  type="text"
                  placeholder="e.g. INV-001"
                  value={form.bill_no}
                  onChange={(e) => setForm({ ...form, bill_no: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                  Bill Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={form.bill_date}
                  onChange={(e) => setForm({ ...form, bill_date: e.target.value })}
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                  Status
                </label>
                <SearchableSelect
                  value={form.status}
                  onChange={(val) => setForm({ ...form, status: val })}
                  options={[
                    { value: "pending", label: "Pending" },
                    { value: "paid", label: "Paid" },
                  ]}
                  className="w-full"
                />
              </div>
            </div>

            {/* Line items table */}
            <div className="border border-gray-200 rounded-xl overflow-hidden mb-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    <th className="px-4 py-3 w-8 text-center">#</th>
                    <th className="px-4 py-3 w-52">Category</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3 w-36 text-right">Amount</th>
                    <th className="px-4 py-3 w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {form.line_items.map((li, idx) => (
                    <tr key={idx} className="border-b border-gray-100 last:border-0">
                      <td className="px-4 py-2 text-center text-gray-400 text-xs">{idx + 1}</td>
                      <td className="px-4 py-2">
                        <SearchableSelect
                          value={li.transaction_category_id}
                          onChange={(val) => updateLine(idx, "transaction_category_id", val)}
                          options={[
                            { value: "", label: "— Category —" },
                            ...cats.map((c) => ({ value: c.id, label: c.name })),
                          ]}
                          placeholder="— Category —"
                          className="w-full py-1.5"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          placeholder="Description..."
                          value={li.description}
                          onChange={(e) => updateLine(idx, "description", e.target.value)}
                          className="w-full border border-gray-200 rounded-md px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                          value={li.amount}
                          onChange={(e) => updateLine(idx, "amount", e.target.value)}
                          className="w-full border border-gray-200 rounded-md px-2 py-1.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-300"
                        />
                      </td>
                      <td className="px-4 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeLine(idx)}
                          disabled={form.line_items.length === 1}
                          className="text-gray-300 hover:text-red-400 disabled:opacity-30 transition"
                        >
                          <X size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Add line + Total row */}
              <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-t border-gray-200">
                <button
                  type="button"
                  onClick={addLine}
                  className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 text-sm font-medium transition"
                >
                  <Plus size={14} /> Add line
                </button>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-gray-600">Total</span>
                  <span className="text-base font-bold text-gray-800 min-w-[90px] text-right">
                    {fmt(lineTotal)}
                  </span>
                </div>
              </div>
            </div>

            {/* Attachment */}
            <div className="mb-5">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Attachment <span className="text-gray-400 font-normal normal-case">(optional)</span>
              </label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer border border-dashed border-gray-300 rounded-lg px-4 py-2.5 text-sm text-gray-500 hover:border-blue-400 hover:text-blue-500 transition">
                  <Paperclip size={15} />
                  {attachmentFile ? attachmentFile.name : "Choose file..."}
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => setAttachmentFile(e.target.files[0] || null)}
                  />
                </label>
                {attachmentFile && (
                  <button
                    type="button"
                    onClick={() => setAttachmentFile(null)}
                    className="text-gray-400 hover:text-red-500"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isPending}
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition disabled:opacity-60"
              >
                <Check size={14} /> {editingId ? "Save Changes" : "Save Bill"}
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

      {/* ── Bills list ── */}
      {isLoading ? (
        <div className="text-center py-10 text-gray-400">Loading...</div>
      ) : bills.length === 0 && !showForm ? (
        <div className="text-center py-16 text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
          <FileText size={40} className="mx-auto mb-3 opacity-40" />
          <p className="font-medium">No bills yet</p>
          <p className="text-sm mt-1">Click "New Bill" to get started.</p>
        </div>
      ) : bills.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500 font-semibold">
                <th className="px-5 py-3 w-6"></th>
                <th className="px-5 py-3">Bill No.</th>
                <th className="px-5 py-3">Bill Date</th>
                <th className="px-5 py-3">Due Date</th>
                <th className="px-5 py-3">Lines</th>
                <th className="px-5 py-3 text-right">Total</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Attachment</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill) => (
                <React.Fragment key={bill.id}>
                  <tr
                    className={`border-b border-gray-100 hover:bg-gray-50 transition ${
                      isOverdue(bill) ? "bg-red-50 hover:bg-red-100" : ""
                    }`}
                  >
                    {/* Expand toggle */}
                    <td className="px-3 py-3 text-center">
                      {bill.line_items && bill.line_items.length > 0 && (
                        <button
                          onClick={() =>
                            setExpandedBill(expandedBill === bill.id ? null : bill.id)
                          }
                          className="text-gray-400 hover:text-gray-600 transition"
                        >
                          <ChevronDown
                            size={15}
                            className={`transition-transform ${
                              expandedBill === bill.id ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      )}
                    </td>
                    <td className="px-5 py-3 font-medium text-gray-700">
                      {bill.bill_no || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-5 py-3 text-gray-700">{bill.bill_date}</td>
                    <td className="px-5 py-3">
                      <span
                        className={
                          isOverdue(bill)
                            ? "text-red-600 font-semibold flex items-center gap-1"
                            : "text-gray-600"
                        }
                      >
                        {isOverdue(bill) && <AlertCircle size={13} />}
                        {bill.due_date ?? "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {bill.line_items?.length ?? 0} line{bill.line_items?.length !== 1 ? "s" : ""}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-gray-800">
                      {fmt(billTotal(bill))}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          STATUS_COLORS[bill.status] ?? "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {bill.status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {bill.attachment_path ? (
                        <span className="flex items-center gap-1 text-blue-500 text-xs">
                          <Paperclip size={13} /> Attached
                        </span>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => startEdit(bill)}
                          className="text-gray-400 hover:text-blue-500 transition"
                          title="Edit"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(bill.id)}
                          className="text-gray-400 hover:text-red-500 transition"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Expanded line items */}
                  {expandedBill === bill.id && bill.line_items?.length > 0 && (
                    <tr className="bg-blue-50">
                      <td colSpan={9} className="px-8 py-0">
                        <table className="w-full text-xs mb-3 mt-2">
                          <thead>
                            <tr className="text-gray-400 uppercase tracking-wide">
                              <th className="text-left py-1 pr-4 w-8">#</th>
                              <th className="text-left py-1 pr-4 w-44">Category</th>
                              <th className="text-left py-1 pr-4">Description</th>
                              <th className="text-right py-1 w-28">Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bill.line_items.map((li, idx) => (
                              <tr key={li.id} className="border-t border-blue-100">
                                <td className="py-1.5 pr-4 text-gray-400">{idx + 1}</td>
                                <td className="py-1.5 pr-4 text-gray-600">
                                  {li.category?.name ?? "—"}
                                </td>
                                <td className="py-1.5 pr-4 text-gray-700">
                                  {li.description ?? "—"}
                                </td>
                                <td className="py-1.5 text-right font-medium text-gray-800">
                                  {fmt(li.amount)}
                                </td>
                              </tr>
                            ))}
                            <tr className="border-t border-blue-200">
                              <td colSpan={3} className="py-1.5 text-right font-semibold text-gray-600 pr-4">
                                Total
                              </td>
                              <td className="py-1.5 text-right font-bold text-gray-800">
                                {fmt(billTotal(bill))}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
