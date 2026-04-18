import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cashTxApi, cashSourcesApi, payeesApi } from "../api/cashApi";
import { ArrowLeft, CheckCircle } from "lucide-react";
import SearchableSelect from "../components/SearchableSelect";

const CATEGORIES = [
  "Sales",
  "Deposits",
  "Loan",
  "Refund",
  "Salary",
  "Supplies",
  "Utilities",
  "Rent",
  "Fuel",
  "Maintenance",
  "Other",
];

export default function RecordCashTransaction() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [type, setType] = useState("CashIn"); // CashIn | CashOut
  const [form, setForm] = useState({
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    cash_source_id: "",
    payee_id: "",
    category: "",
    note: "",
  });
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const { data: sources = [] } = useQuery({
    queryKey: ["cash-sources"],
    queryFn: () => cashSourcesApi.getAll(),
  });

  const { data: payees = [] } = useQuery({
    queryKey: ["payees"],
    queryFn: () => payeesApi.getAll(),
    enabled: type === "CashOut",
  });

  const mutation = useMutation({
    mutationFn: (data) => cashTxApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cash-summary"] });
      qc.invalidateQueries({ queryKey: ["cash-transactions"] });
      setSuccess(true);
      setForm({
        amount: "",
        date: new Date().toISOString().slice(0, 10),
        cash_source_id: "",
        payee_id: "",
        category: "",
        note: "",
      });
      setError("");
      setTimeout(() => setSuccess(false), 3000);
    },
    onError: (err) => {
      setError(err.response?.data?.detail || "Failed to save transaction");
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0) {
      setError("Please enter a valid amount greater than 0");
      return;
    }
    const payload = {
      amount: parseFloat(form.amount),
      date: form.date,
      transaction_type: type,
      cash_source_id: form.cash_source_id ? parseInt(form.cash_source_id) : null,
      payee_id: type === "CashOut" && form.payee_id ? parseInt(form.payee_id) : null,
      category: form.category || null,
      note: form.note || null,
    };
    mutation.mutate(payload);
  };

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300";

  return (
    <div className="max-w-lg mx-auto">
      <button
        onClick={() => navigate("/cash-wallet")}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-5"
      >
        <ArrowLeft size={15} /> Back to Cash Wallet
      </button>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-7">
        <h1 className="text-xl font-bold text-gray-800 mb-6">Record Cash Transaction</h1>

        {/* Type toggle */}
        <div className="flex rounded-lg overflow-hidden border border-gray-200 mb-6">
          {["CashIn", "CashOut"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`flex-1 py-2.5 text-sm font-semibold transition ${
                type === t
                  ? t === "CashIn"
                    ? "bg-emerald-500 text-white"
                    : "bg-red-500 text-white"
                  : "bg-white text-gray-500 hover:bg-gray-50"
              }`}
            >
              {t === "CashIn" ? "Cash In (+)" : "Cash Out (-)"}
            </button>
          ))}
        </div>

        {success && (
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg px-4 py-3 mb-4 text-sm">
            <CheckCircle size={16} /> Transaction saved successfully!
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-4 py-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Amount <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className={inputClass}
              required
            />
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className={inputClass}
              required
            />
          </div>

          {/* Source / Business Name — CashIn only */}
          {type === "CashIn" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Source / Business Name
              </label>
              <SearchableSelect
                value={form.cash_source_id}
                onChange={(val) => setForm({ ...form, cash_source_id: val })}
                options={[
                  { value: "", label: "— Select source —" },
                  ...sources.map((s) => ({ value: s.id, label: s.name })),
                ]}
                placeholder="— Select source —"
                className="w-full"
              />
            </div>
          )}

          {/* Payee — CashOut only */}
          {type === "CashOut" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Paid To (Payee) <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                value={form.payee_id}
                onChange={(val) => setForm({ ...form, payee_id: val })}
                options={[
                  { value: "", label: "— Select payee —" },
                  ...payees.map((p) => ({
                    value: p.id,
                    label: `${p.first_name} ${p.last_name} (${p.payee_type})`,
                  })),
                ]}
                placeholder="— Select payee —"
                className="w-full"
              />
            </div>
          )}

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <SearchableSelect
              value={form.category}
              onChange={(val) => setForm({ ...form, category: val })}
              options={[
                { value: "", label: "— Select category —" },
                ...CATEGORIES.map((c) => ({ value: c, label: c })),
              ]}
              placeholder="— Select category —"
              className="w-full"
            />
          </div>

          {/* Note */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
            <textarea
              rows={3}
              placeholder="Optional note..."
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className={inputClass + " resize-none"}
            />
          </div>

          <button
            type="submit"
            disabled={mutation.isPending}
            className={`w-full py-3 rounded-lg text-white font-semibold text-sm transition ${
              type === "CashIn"
                ? "bg-emerald-500 hover:bg-emerald-600"
                : "bg-red-500 hover:bg-red-600"
            } disabled:opacity-60`}
          >
            {mutation.isPending
              ? "Saving..."
              : type === "CashIn"
              ? "Record Cash In"
              : "Record Cash Out"}
          </button>
        </form>
      </div>
    </div>
  );
}
