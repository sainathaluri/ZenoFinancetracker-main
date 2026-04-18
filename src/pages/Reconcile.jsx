import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { reconcileApi } from "../api/cashApi";
import { useCompany } from "../contexts/CompanyContext";
import {
  Building2, Search, X, CheckCircle, Link2, Link2Off,
  ChevronDown, ChevronRight, FileText, AlertCircle,
} from "lucide-react";

const fmt = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n ?? 0);

const billTotal = (bill) =>
  bill?.line_items?.length > 0
    ? bill.line_items.reduce((s, li) => s + (li.amount || 0), 0)
    : bill?.amount || 0;

// ── Status helpers ──────────────────────────────────────────────────────────

const STATUS_LABEL = {
  in_review: "Pending",
  posted: "Reviewed",
  matched: "Matched",
};

function StatusBadge({ status }) {
  const cls =
    status === "matched"
      ? "bg-green-100 text-green-700"
      : status === "posted"
      ? "bg-blue-100 text-blue-700"
      : "bg-yellow-100 text-yellow-700";
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${cls}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

function BillLinkedBadge({ txn }) {
  if (txn.bill_id) {
    return (
      <span className="flex items-center gap-1 text-green-600 font-medium text-xs">
        <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
        Linked
      </span>
    );
  }
  if (txn.status === "posted") {
    return (
      <span className="flex items-center gap-1 text-yellow-600 font-medium text-xs">
        <span className="w-2 h-2 rounded-full bg-yellow-400 inline-block" />
        Not Linked
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-red-500 font-medium text-xs">
      <span className="w-2 h-2 rounded-full bg-red-400 inline-block" />
      Not Linked
    </span>
  );
}

// ── Match Bill Popup ─────────────────────────────────────────────────────────

function MatchBillModal({ transaction, companyId, onClose, onMatch }) {
  const [selectedBillId, setSelectedBillId] = useState(null);
  const [search, setSearch] = useState("");

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ["unmatched-bills", companyId],
    queryFn: () => reconcileApi.getUnmatchedBills({ company_id: companyId }),
    enabled: !!companyId,
  });

  const filtered = bills.filter((b) => {
    const q = search.toLowerCase();
    return (
      !q ||
      (b.bill_no || "").toLowerCase().includes(q) ||
      (b.description || "").toLowerCase().includes(q) ||
      String(billTotal(b)).includes(q)
    );
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h3 className="font-semibold text-gray-800 text-lg">Match to Bill</h3>
            <p className="text-sm text-gray-500 mt-0.5">
              Transaction: {transaction.description || transaction.vendor || "—"}&nbsp;·&nbsp;
              <span className="font-medium">{fmt(transaction.amount)}</span>
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        {/* Search */}
        <div className="px-6 py-3 border-b border-gray-100">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by Bill #, description, amount..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>
        </div>

        {/* Bills table */}
        <div className="overflow-y-auto flex-1">
          {isLoading ? (
            <div className="py-10 text-center text-gray-400 text-sm">Loading bills...</div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center text-gray-400 text-sm">
              <FileText size={32} className="mx-auto mb-2 opacity-30" />
              No unmatched bills found
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 font-semibold border-b border-gray-200">
                  <th className="px-5 py-3 text-left">Bill #</th>
                  <th className="px-5 py-3 text-left">Description</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-left">Due Date</th>
                  <th className="px-5 py-3 text-center">Select</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((bill) => (
                  <tr
                    key={bill.id}
                    className={`border-b border-gray-100 cursor-pointer transition ${
                      selectedBillId === bill.id
                        ? "bg-blue-50"
                        : "hover:bg-gray-50"
                    }`}
                    onClick={() => setSelectedBillId(bill.id)}
                  >
                    <td className="px-5 py-3 font-medium text-gray-700">
                      {bill.bill_no || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-5 py-3 text-gray-600 max-w-[200px] truncate">
                      {bill.description || "—"}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-gray-800">
                      {fmt(billTotal(bill))}
                    </td>
                    <td className="px-5 py-3 text-gray-500">{bill.due_date ?? "—"}</td>
                    <td className="px-5 py-3 text-center">
                      <span
                        className={`w-5 h-5 inline-flex items-center justify-center rounded-full border-2 transition ${
                          selectedBillId === bill.id
                            ? "border-blue-600 bg-blue-600"
                            : "border-gray-300"
                        }`}
                      >
                        {selectedBillId === bill.id && (
                          <span className="w-2 h-2 rounded-full bg-white" />
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            onClick={() => selectedBillId && onMatch(selectedBillId)}
            disabled={!selectedBillId}
            className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
          >
            <Link2 size={14} /> Match Bill
          </button>
        </div>
      </div>
    </div>
  );
}

// ── View Bill Popup ──────────────────────────────────────────────────────────

function ViewBillModal({ bill, onClose }) {
  if (!bill) return null;
  const total = billTotal(bill);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl flex flex-col max-h-[80vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-800 text-lg">Bill Details</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
          {/* Header info */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-400 text-xs uppercase tracking-wide">Bill No.</span>
              <p className="font-medium text-gray-800 mt-0.5">{bill.bill_no || "—"}</p>
            </div>
            <div>
              <span className="text-gray-400 text-xs uppercase tracking-wide">Status</span>
              <p className="mt-0.5">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    bill.status === "paid"
                      ? "bg-green-100 text-green-700"
                      : "bg-yellow-100 text-yellow-700"
                  }`}
                >
                  {bill.status}
                </span>
              </p>
            </div>
            <div>
              <span className="text-gray-400 text-xs uppercase tracking-wide">Bill Date</span>
              <p className="font-medium text-gray-800 mt-0.5">{bill.bill_date ?? "—"}</p>
            </div>
            <div>
              <span className="text-gray-400 text-xs uppercase tracking-wide">Due Date</span>
              <p className="font-medium text-gray-800 mt-0.5">{bill.due_date ?? "—"}</p>
            </div>
            {bill.description && (
              <div className="col-span-2">
                <span className="text-gray-400 text-xs uppercase tracking-wide">Description</span>
                <p className="text-gray-700 mt-0.5">{bill.description}</p>
              </div>
            )}
          </div>

          {/* Line items */}
          {bill.line_items?.length > 0 ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">
                Line Items
              </p>
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 font-semibold border-b border-gray-200">
                      <th className="px-4 py-2.5 text-left">Category</th>
                      <th className="px-4 py-2.5 text-left">Description</th>
                      <th className="px-4 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bill.line_items.map((li, i) => (
                      <tr key={i} className="border-b last:border-0 border-gray-100">
                        <td className="px-4 py-2.5 text-gray-600">{li.category?.name ?? "—"}</td>
                        <td className="px-4 py-2.5 text-gray-700">{li.description ?? "—"}</td>
                        <td className="px-4 py-2.5 text-right font-medium">{fmt(li.amount)}</td>
                      </tr>
                    ))}
                    <tr className="bg-gray-50 border-t border-gray-200">
                      <td colSpan={2} className="px-4 py-2.5 text-right font-semibold text-gray-600">
                        Total
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-gray-800">{fmt(total)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400 italic">No line items</p>
          )}
        </div>

        <div className="flex justify-end px-6 py-4 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Reconcile Page ──────────────────────────────────────────────────────

export default function Reconcile() {
  const { selectedCompany } = useCompany();
  const qc = useQueryClient();

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [matchingTxn, setMatchingTxn] = useState(null);
  const [viewingBill, setViewingBill] = useState(null);
  const [error, setError] = useState("");

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ["reconcile", selectedCompany, startDate, endDate, search],
    queryFn: () =>
      reconcileApi.getTransactions({
        company_id: selectedCompany || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        search: search || undefined,
      }),
    enabled: !!selectedCompany,
  });

  const matchMutation = useMutation({
    mutationFn: ({ transactionId, billId }) =>
      reconcileApi.match({ transaction_id: transactionId, bill_id: billId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reconcile"] });
      qc.invalidateQueries({ queryKey: ["unmatched-bills"] });
      setMatchingTxn(null);
      setError("");
    },
    onError: (err) => setError(err.response?.data?.detail || "Failed to match"),
  });

  const unmatchMutation = useMutation({
    mutationFn: (txnId) => reconcileApi.unmatch(txnId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reconcile"] });
      qc.invalidateQueries({ queryKey: ["unmatched-bills"] });
    },
  });

  const handleMatch = (billId) => {
    if (!matchingTxn) return;
    matchMutation.mutate({ transactionId: matchingTxn.id, billId });
  };

  const clearFilters = () => {
    setStartDate("");
    setEndDate("");
    setSearch("");
  };

  const hasFilters = startDate || endDate || search;

  if (!selectedCompany) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-400">
        <Building2 size={48} className="mb-4 opacity-40" />
        <p className="font-medium text-lg">Please select a company</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Reconcile</h1>
        <p className="text-sm text-gray-500 mt-1">Match bank transactions to bills</p>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 rounded-lg px-4 py-2.5 text-sm">
          <AlertCircle size={15} />
          {error}
          <button onClick={() => setError("")} className="ml-auto">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-600 whitespace-nowrap">From:</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-600 whitespace-nowrap">To:</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search amount or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-500 hover:bg-gray-50 transition"
            >
              <X size={13} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-5 text-xs text-gray-500">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block" /> Matched to bill
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 inline-block" /> Reviewed, not linked
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-400 inline-block" /> Pending, not linked
        </span>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="text-center py-10 text-gray-400">Loading...</div>
      ) : transactions.length === 0 ? (
        <div className="text-center py-16 text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
          <GitCompareIcon className="mx-auto mb-3 opacity-30 w-10 h-10" />
          <p className="font-medium">No transactions found</p>
          <p className="text-sm mt-1">
            {hasFilters
              ? "Try adjusting your filters."
              : "Transactions will appear here once bank transactions are uploaded."}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm min-w-[750px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Bill Linked</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((txn) => (
                <tr
                  key={txn.id}
                  className={`border-b last:border-0 border-gray-100 hover:bg-gray-50 transition ${
                    txn.bill_id ? "bg-green-50/30" : ""
                  }`}
                >
                  <td className="px-5 py-3 text-gray-600 whitespace-nowrap">{txn.date ?? "—"}</td>
                  <td className="px-5 py-3 text-gray-800 max-w-[260px]">
                    <div className="truncate">{txn.description || txn.vendor || "—"}</div>
                    {txn.bank_account && (
                      <div className="text-xs text-gray-400 mt-0.5">{txn.bank_account.account_name}</div>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-gray-800 whitespace-nowrap">
                    {fmt(txn.amount)}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={txn.status} />
                  </td>
                  <td className="px-5 py-3">
                    <BillLinkedBadge txn={txn} />
                    {txn.bill && (
                      <div className="text-xs text-gray-400 mt-0.5">
                        {txn.bill.bill_no ? `#${txn.bill.bill_no}` : `Bill ${txn.bill.id}`}
                        {" · "}
                        {fmt(billTotal(txn.bill))}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {txn.bill_id ? (
                        <>
                          <button
                            onClick={() => setViewingBill(txn.bill)}
                            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium border border-blue-200 rounded-md px-2.5 py-1 transition"
                            title="View Bill"
                          >
                            <FileText size={12} /> View Bill
                          </button>
                          <button
                            onClick={() => unmatchMutation.mutate(txn.id)}
                            className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-500 font-medium border border-gray-200 rounded-md px-2.5 py-1 transition"
                            title="Unmatch"
                          >
                            <Link2Off size={12} /> Unmatch
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => setMatchingTxn(txn)}
                          className="flex items-center gap-1 text-xs text-white bg-blue-600 hover:bg-blue-700 font-medium rounded-md px-3 py-1.5 transition"
                          title="Match to Bill"
                        >
                          <Link2 size={12} /> Match Bill
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="px-5 py-3 border-t border-gray-100 text-xs text-gray-400 flex items-center justify-between">
            <span>
              {transactions.length} transaction{transactions.length !== 1 ? "s" : ""}
            </span>
            <span>
              {transactions.filter((t) => t.bill_id).length} matched ·{" "}
              {transactions.filter((t) => !t.bill_id).length} unmatched
            </span>
          </div>
        </div>
      )}

      {/* Match Bill popup */}
      {matchingTxn && (
        <MatchBillModal
          transaction={matchingTxn}
          companyId={selectedCompany}
          onClose={() => setMatchingTxn(null)}
          onMatch={handleMatch}
        />
      )}

      {/* View Bill popup */}
      {viewingBill && (
        <ViewBillModal bill={viewingBill} onClose={() => setViewingBill(null)} />
      )}
    </div>
  );
}

// inline SVG fallback for GitCompare since it might not be in the user's lucide version
function GitCompareIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <circle cx="18" cy="18" r="3" /><circle cx="6" cy="6" r="3" />
      <path d="M13 6h3a2 2 0 0 1 2 2v7" /><path d="M11 18H8a2 2 0 0 1-2-2V9" />
      <polyline points="15 9 18 6 21 9" /><polyline points="9 15 6 18 3 15" />
    </svg>
  );
}
