import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { cashTxApi, cashSourcesApi, payeesApi } from "../api/cashApi";
import { Plus, Download, Trash2, ArrowLeft } from "lucide-react";
import SearchableSelect from "../components/SearchableSelect";

const fmt = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n ?? 0);

const Badge = ({ type }) =>
  type === "CashIn" ? (
    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-xs font-semibold">
      Cash In
    </span>
  ) : (
    <span className="px-2 py-0.5 bg-red-100 text-red-600 rounded text-xs font-semibold">
      Cash Out
    </span>
  );

export default function CashLedger() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterSource, setFilterSource] = useState("");
  const [filterPayee, setFilterPayee] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  const params = {};
  if (dateFrom) params.date_from = dateFrom;
  if (dateTo) params.date_to = dateTo;
  if (filterType) params.transaction_type = filterType;
  if (filterSource) params.cash_source_id = filterSource;
  if (filterCategory) params.category = filterCategory;

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ["cash-transactions", params],
    queryFn: () => cashTxApi.getAll(params),
  });

  const { data: sources = [] } = useQuery({
    queryKey: ["cash-sources"],
    queryFn: () => cashSourcesApi.getAll(),
  });

  const { data: payees = [] } = useQuery({
    queryKey: ["payees"],
    queryFn: () => payeesApi.getAll(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => cashTxApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cash-transactions"] }),
  });

  // Client-side payee filter (applied before balance calculation)
  const filtered = useMemo(() => {
    if (!filterPayee) return transactions;
    return transactions.filter((t) => String(t.payee_id) === filterPayee);
  }, [transactions, filterPayee]);

  // Running balance (ascending date order)
  const withBalance = useMemo(() => {
    const sorted = [...filtered].sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );
    let running = 0;
    return sorted.map((tx) => {
      running += tx.transaction_type === "CashIn" ? tx.amount : -tx.amount;
      return { ...tx, running_balance: running };
    });
  }, [transactions]);

  // Display in descending date order for the table
  const displayRows = [...withBalance].reverse();

  const totalIn = filtered
    .filter((t) => t.transaction_type === "CashIn")
    .reduce((s, t) => s + t.amount, 0);
  const totalOut = filtered
    .filter((t) => t.transaction_type === "CashOut")
    .reduce((s, t) => s + t.amount, 0);

  // CSV Export
  const handleExport = () => {
    const headers = [
      "Date",
      "Type",
      "Amount",
      "Source",
      "Payee",
      "Category",
      "Note",
      "Running Balance",
    ];
    const rows = displayRows.map((tx) => [
      tx.date,
      tx.transaction_type,
      tx.amount,
      tx.cash_source?.name ?? "",
      tx.payee ? `${tx.payee.first_name} ${tx.payee.last_name}` : "",
      tx.category ?? "",
      (tx.note ?? "").replace(/,/g, " "),
      tx.running_balance.toFixed(2),
    ]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cash_ledger_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = (id) => {
    if (window.confirm("Delete this transaction?")) deleteMutation.mutate(id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <button
            onClick={() => navigate("/cash-wallet")}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-1"
          >
            <ArrowLeft size={14} /> Cash Wallet
          </button>
          <h1 className="text-2xl font-bold text-gray-800">Cash Ledger</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate("/record-cash")}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            <Plus size={15} /> New
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs text-gray-500 mb-1">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Type</label>
          <SearchableSelect
            value={filterType}
            onChange={(val) => setFilterType(val)}
            options={[
              { value: "", label: "All" },
              { value: "CashIn", label: "Cash In" },
              { value: "CashOut", label: "Cash Out" },
            ]}
            className="py-1.5 min-w-[120px]"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Source</label>
          <SearchableSelect
            value={filterSource}
            onChange={(val) => setFilterSource(val)}
            options={[
              { value: "", label: "All" },
              ...sources.map((s) => ({ value: s.id, label: s.name })),
            ]}
            className="py-1.5 min-w-[140px]"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Payee</label>
          <SearchableSelect
            value={filterPayee}
            onChange={(val) => setFilterPayee(val)}
            options={[
              { value: "", label: "All" },
              ...payees.map((p) => ({
                value: p.id,
                label: `${p.first_name} ${p.last_name}`,
              })),
            ]}
            className="py-1.5 min-w-[140px]"
          />
        </div>
        {(dateFrom || dateTo || filterType || filterSource || filterPayee) && (
          <button
            onClick={() => {
              setDateFrom("");
              setDateTo("");
              setFilterType("");
              setFilterSource("");
              setFilterPayee("");
              setFilterCategory("");
            }}
            className="text-xs text-red-500 hover:underline self-end pb-1.5"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Summary bar */}
      {!isLoading && transactions.length > 0 && (
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div className="bg-emerald-50 rounded-xl p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">Total Cash In</p>
            <p className="font-bold text-emerald-600 text-lg">{fmt(totalIn)}</p>
          </div>
          <div className="bg-red-50 rounded-xl p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">Total Cash Out</p>
            <p className="font-bold text-red-500 text-lg">{fmt(totalOut)}</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">Net</p>
            <p
              className={`font-bold text-lg ${
                totalIn - totalOut >= 0 ? "text-blue-600" : "text-orange-500"
              }`}
            >
              {fmt(totalIn - totalOut)}
            </p>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        {isLoading ? (
          <div className="p-10 text-center text-gray-400">Loading...</div>
        ) : displayRows.length === 0 ? (
          <div className="p-16 text-center text-gray-400">
            <p className="font-medium">No transactions found</p>
            <p className="text-sm mt-1">Adjust your filters or record a new transaction.</p>
          </div>
        ) : (
          <table className="w-full text-sm min-w-[700px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-left text-gray-600 text-xs uppercase tracking-wide">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Paid To</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Note</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {displayRows.map((tx) => (
                <tr
                  key={tx.id}
                  className="border-b last:border-0 border-gray-100 hover:bg-gray-50 transition"
                >
                  <td className="px-4 py-3 whitespace-nowrap text-gray-700">{tx.date}</td>
                  <td className="px-4 py-3">
                    <Badge type={tx.transaction_type} />
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-semibold ${
                      tx.transaction_type === "CashIn" ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    {tx.transaction_type === "CashIn" ? "+" : "-"}
                    {fmt(tx.amount)}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{tx.cash_source?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {tx.payee
                      ? `${tx.payee.first_name} ${tx.payee.last_name}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{tx.category ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-400 max-w-[160px] truncate">{tx.note ?? ""}</td>
                  <td
                    className={`px-4 py-3 text-right font-bold ${
                      tx.running_balance >= 0 ? "text-blue-600" : "text-orange-500"
                    }`}
                  >
                    {fmt(tx.running_balance)}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleDelete(tx.id)}
                      className="text-gray-300 hover:text-red-500 transition"
                      title="Delete"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
