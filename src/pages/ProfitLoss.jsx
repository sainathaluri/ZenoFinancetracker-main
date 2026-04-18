import { useState, useCallback } from "react";
import { useApi } from "../hooks/useApi";
import { useCompany } from "../contexts/CompanyContext";
import { RefreshCw, Building2, X, ChevronDown, ChevronRight } from "lucide-react";
import SearchableSelect from "../components/SearchableSelect";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmtCurrency = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n ?? 0);

const fmtPct = (value, totalIncome) => {
  if (!totalIncome || totalIncome === 0) return "—";
  return `${((value / totalIncome) * 100).toFixed(2)}%`;
};

const formatPeriodLabel = (key, groupBy) => {
  if (groupBy === "year") return key;
  if (groupBy === "week") {
    const [year, week] = key.split("-W");
    return `Wk ${week}, ${year}`;
  }
  // month: "2024-01" → "Jan 2024"
  try {
    const [year, month] = key.split("-");
    const d = new Date(parseInt(year), parseInt(month) - 1, 1);
    return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  } catch {
    return key;
  }
};

// ─── Drill-down modal ─────────────────────────────────────────────────────────

function DrillDownModal({ data, onClose }) {
  if (!data) return null;
  const { categoryName, periodLabel, transactions } = data;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h3 className="font-bold text-gray-800 text-lg">{categoryName}</h3>
            <p className="text-sm text-gray-500 mt-0.5">{periodLabel}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Transactions table */}
        <div className="overflow-y-auto flex-1">
          {transactions.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm">
              No transactions for this period.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500 sticky top-0">
                  <th className="px-5 py-3 text-left">Date</th>
                  <th className="px-5 py-3 text-left">Vendor / Description</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((txn) => (
                  <tr
                    key={txn.id}
                    className="border-b last:border-0 border-gray-100 hover:bg-gray-50"
                  >
                    <td className="px-5 py-2.5 text-gray-600 whitespace-nowrap">
                      {txn.date
                        ? new Date(txn.date + "T00:00:00").toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "—"}
                    </td>
                    <td className="px-5 py-2.5 text-gray-800">
                      {txn.description || txn.vendor || "—"}
                    </td>
                    <td
                      className={`px-5 py-2.5 text-right font-medium ${
                        txn.amount < 0 ? "text-red-600" : "text-emerald-600"
                      }`}
                    >
                      {fmtCurrency(Math.abs(txn.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50 border-t-2 border-gray-200">
                  <td colSpan={2} className="px-5 py-2.5 font-semibold text-gray-700 text-sm">
                    Total
                  </td>
                  <td className="px-5 py-2.5 text-right font-bold text-gray-800">
                    {fmtCurrency(
                      transactions.reduce((s, t) => s + Math.abs(t.amount), 0)
                    )}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Amount cell (clickable if non-zero) ─────────────────────────────────────

function AmountCell({ amount, onClick, className = "" }) {
  if (!amount) {
    return (
      <td className={`px-3 py-2.5 text-right text-gray-300 text-sm ${className}`}>
        —
      </td>
    );
  }
  return (
    <td
      className={`px-3 py-2.5 text-right text-sm cursor-pointer hover:bg-blue-50 hover:text-blue-700 rounded transition ${className}`}
      onClick={onClick}
    >
      {fmtCurrency(amount)}
    </td>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ProfitLoss() {
  const { selectedCompany, companies } = useCompany();
  const { fetchWithAuth } = useApi();

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [groupBy, setGroupBy] = useState("month");
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [drillDown, setDrillDown] = useState(null);
  const [collapsedSections, setCollapsedSections] = useState({});

  const companyName =
    companies.find((c) => c.id === selectedCompany)?.name || "—";

  const fetchReport = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    setError("");
    try {
      let url = `/api/profit-loss/?company_id=${selectedCompany}&group_by=${groupBy}`;
      if (fromDate) url += `&from_date=${fromDate}`;
      if (toDate) url += `&to_date=${toDate}`;
      const res = await fetchWithAuth(url);
      if (!res || !res.ok) {
        setError("Failed to load report data.");
        return;
      }
      const json = await res.json();
      setReportData(json);
    } catch (err) {
      setError("An error occurred while loading the report.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [selectedCompany, groupBy, fromDate, toDate, fetchWithAuth]);

  const openDrillDown = (categoryName, period, transactions, groupBy) => {
    setDrillDown({
      categoryName,
      periodLabel: period ? formatPeriodLabel(period, groupBy) : "All Periods",
      transactions: transactions || [],
    });
  };

  const toggleSection = (key) =>
    setCollapsedSections((prev) => ({ ...prev, [key]: !prev[key] }));

  // ── Guard: no company ──────────────────────────────────────────────────────
  if (!selectedCompany) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-400">
        <Building2 size={48} className="mb-4 opacity-40" />
        <p className="font-medium text-lg">Please select a company</p>
        <p className="text-sm mt-1">Select a company to generate the report.</p>
      </div>
    );
  }

  const periods = reportData?.periods ?? [];
  const groupByLabel = reportData?.group_by ?? groupBy;
  const incomeRows = reportData?.income_categories ?? [];
  const expenseRows = reportData?.expense_categories ?? [];
  const incomeTotals = reportData?.income_totals ?? {};
  const expenseTotals = reportData?.expense_totals ?? {};
  const netIncomeTotals = reportData?.net_income_totals ?? {};
  const grandIncome = reportData?.grand_total_income ?? 0;
  const grandExpenses = reportData?.grand_total_expenses ?? 0;
  const grandNet = reportData?.grand_net_income ?? 0;

  const isProfit = grandNet >= 0;

  // ── Date range label ───────────────────────────────────────────────────────
  const dateRangeLabel = (() => {
    if (fromDate && toDate)
      return `${new Date(fromDate + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })} – ${new Date(toDate + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`;
    if (fromDate)
      return `From ${new Date(fromDate + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`;
    if (toDate)
      return `Through ${new Date(toDate + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`;
    return "All Dates";
  })();

  // ── Shared column widths ───────────────────────────────────────────────────
  const FIRST_COL = "w-52 min-w-[200px]";
  const DATA_COL = "min-w-[110px]";
  const PCT_COL = "min-w-[90px]";
  const TOTAL_COL = "min-w-[120px]";
  const TOTAL_PCT_COL = "min-w-[110px]";

  return (
    <div className="space-y-5">
      {/* ── Filters ─────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>
          <div className="w-48">
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Display Columns By
            </label>
            <SearchableSelect
              value={groupBy}
              onChange={setGroupBy}
              options={[
                { value: "year", label: "Year" },
                { value: "month", label: "Month" },
                { value: "week", label: "Week" },
              ]}
              placeholder="Select grouping"
            />
          </div>
          <button
            onClick={fetchReport}
            disabled={loading}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-5 py-2 rounded-lg text-sm font-semibold transition"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            {loading ? "Loading…" : "Refresh"}
          </button>
          {(fromDate || toDate) && (
            <button
              onClick={() => {
                setFromDate("");
                setToDate("");
              }}
              className="text-sm text-gray-400 hover:text-gray-600 underline"
            >
              Clear dates
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* ── Report ──────────────────────────────────────────────────────────── */}
      {reportData && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          {/* Report header */}
          <div className="px-6 py-5 border-b border-gray-100 text-center">
            <h1 className="text-xl font-bold text-gray-800">
              Profit &amp; Loss – % of Total Income
            </h1>
            <p className="text-base font-semibold text-gray-700 mt-1">{companyName}</p>
            <p className="text-sm text-gray-500 mt-0.5">{dateRangeLabel}</p>
          </div>

          {periods.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <p className="font-medium">No transactions found for the selected period.</p>
              <p className="text-sm mt-1">Try adjusting the date range or company.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-separate border-spacing-0">
                {/* ── Column headers ─────────────────────────────────────── */}
                <thead>
                  <tr className="bg-gray-50">
                    <th
                      className={`${FIRST_COL} sticky left-0 bg-gray-50 z-10 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-500 border-b border-r border-gray-200`}
                    >
                      Category
                    </th>
                    {periods.map((p) => (
                      <th
                        key={p}
                        className={`${DATA_COL} px-3 py-3 text-right text-xs font-bold uppercase tracking-wide text-gray-500 border-b border-gray-200`}
                      >
                        {formatPeriodLabel(p, groupByLabel)}
                      </th>
                    ))}
                    <th
                      className={`${TOTAL_COL} px-3 py-3 text-right text-xs font-bold uppercase tracking-wide text-gray-700 border-b border-l border-gray-200 bg-gray-100`}
                    >
                      Total
                    </th>
                    <th
                      className={`${TOTAL_PCT_COL} px-3 py-3 text-right text-xs font-bold uppercase tracking-wide text-blue-700 border-b border-gray-200 bg-blue-50`}
                    >
                      % of Income
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {/* ════════════════════════════════════════════════
                      INCOME SECTION
                  ════════════════════════════════════════════════ */}
                  <tr className="bg-emerald-50">
                    <td
                      colSpan={periods.length + 3}
                      className="sticky left-0 px-4 py-2 text-xs font-bold uppercase tracking-widest text-emerald-700 border-b border-emerald-100 cursor-pointer select-none"
                      onClick={() => toggleSection("income")}
                    >
                      <span className="flex items-center gap-1.5">
                        {collapsedSections["income"] ? (
                          <ChevronRight size={13} />
                        ) : (
                          <ChevronDown size={13} />
                        )}
                        Income
                      </span>
                    </td>
                  </tr>

                  {!collapsedSections["income"] &&
                    incomeRows.map((row) => (
                      <tr
                        key={row.category_id}
                        className="border-b border-gray-100 hover:bg-gray-50 transition"
                      >
                        {/* Category name */}
                        <td
                          className={`${FIRST_COL} sticky left-0 bg-white px-4 py-2.5 font-medium text-gray-800 border-r border-gray-100 z-10`}
                        >
                          {row.category_name}
                        </td>
                        {/* Period amounts */}
                        {periods.map((p) => (
                          <AmountCell
                            key={p}
                            amount={row.amounts[p]}
                            onClick={() =>
                              openDrillDown(
                                row.category_name,
                                p,
                                row.transactions[p],
                                groupByLabel
                              )
                            }
                          />
                        ))}
                        {/* Total */}
                        <AmountCell
                          amount={row.total}
                          className="bg-gray-50 border-l border-gray-200 font-semibold text-gray-800"
                          onClick={() =>
                            openDrillDown(
                              row.category_name,
                              null,
                              periods.flatMap((p) => row.transactions[p] || []),
                              groupByLabel
                            )
                          }
                        />
                        {/* % of Total Income */}
                        <td className="px-3 py-2.5 text-right text-sm text-blue-700 bg-blue-50 font-medium">
                          {fmtPct(row.total, grandIncome)}
                        </td>
                      </tr>
                    ))}

                  {/* Gross Profit (income subtotal) */}
                  <tr className="bg-emerald-50 border-t-2 border-emerald-200">
                    <td
                      className={`${FIRST_COL} sticky left-0 bg-emerald-50 px-4 py-2.5 font-bold text-emerald-800 border-r border-emerald-200 z-10`}
                    >
                      Gross Profit
                    </td>
                    {periods.map((p) => (
                      <td
                        key={p}
                        className="px-3 py-2.5 text-right font-bold text-emerald-700 text-sm"
                      >
                        {fmtCurrency(incomeTotals[p] ?? 0)}
                      </td>
                    ))}
                    <td className="px-3 py-2.5 text-right font-bold text-emerald-800 text-sm bg-emerald-100 border-l border-emerald-200">
                      {fmtCurrency(grandIncome)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-emerald-800 text-sm bg-blue-50">
                      100.00%
                    </td>
                  </tr>

                  {/* Spacer */}
                  <tr className="h-2 bg-gray-50">
                    <td colSpan={periods.length + 3} />
                  </tr>

                  {/* ════════════════════════════════════════════════
                      EXPENSES SECTION
                  ════════════════════════════════════════════════ */}
                  <tr className="bg-red-50">
                    <td
                      colSpan={periods.length + 3}
                      className="sticky left-0 px-4 py-2 text-xs font-bold uppercase tracking-widest text-red-700 border-b border-red-100 cursor-pointer select-none"
                      onClick={() => toggleSection("expenses")}
                    >
                      <span className="flex items-center gap-1.5">
                        {collapsedSections["expenses"] ? (
                          <ChevronRight size={13} />
                        ) : (
                          <ChevronDown size={13} />
                        )}
                        Expenses
                      </span>
                    </td>
                  </tr>

                  {!collapsedSections["expenses"] &&
                    expenseRows.map((row) => (
                      <tr
                        key={row.category_id}
                        className="border-b border-gray-100 hover:bg-gray-50 transition"
                      >
                        <td
                          className={`${FIRST_COL} sticky left-0 bg-white px-4 py-2.5 font-medium text-gray-800 border-r border-gray-100 z-10`}
                        >
                          {row.category_name}
                        </td>
                        {periods.map((p) => (
                          <AmountCell
                            key={p}
                            amount={row.amounts[p]}
                            onClick={() =>
                              openDrillDown(
                                row.category_name,
                                p,
                                row.transactions[p],
                                groupByLabel
                              )
                            }
                          />
                        ))}
                        <AmountCell
                          amount={row.total}
                          className="bg-gray-50 border-l border-gray-200 font-semibold text-gray-800"
                          onClick={() =>
                            openDrillDown(
                              row.category_name,
                              null,
                              periods.flatMap((p) => row.transactions[p] || []),
                              groupByLabel
                            )
                          }
                        />
                        <td className="px-3 py-2.5 text-right text-sm text-blue-700 bg-blue-50 font-medium">
                          {fmtPct(row.total, grandIncome)}
                        </td>
                      </tr>
                    ))}

                  {/* Total Expenses */}
                  <tr className="bg-red-50 border-t-2 border-red-200">
                    <td
                      className={`${FIRST_COL} sticky left-0 bg-red-50 px-4 py-2.5 font-bold text-red-800 border-r border-red-200 z-10`}
                    >
                      Total Expenses
                    </td>
                    {periods.map((p) => (
                      <td
                        key={p}
                        className="px-3 py-2.5 text-right font-bold text-red-700 text-sm"
                      >
                        {fmtCurrency(expenseTotals[p] ?? 0)}
                      </td>
                    ))}
                    <td className="px-3 py-2.5 text-right font-bold text-red-800 text-sm bg-red-100 border-l border-red-200">
                      {fmtCurrency(grandExpenses)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-red-800 text-sm bg-blue-50">
                      {fmtPct(grandExpenses, grandIncome)}
                    </td>
                  </tr>

                  {/* Spacer */}
                  <tr className="h-2 bg-gray-50">
                    <td colSpan={periods.length + 3} />
                  </tr>

                  {/* ════════════════════════════════════════════════
                      NET INCOME ROW
                  ════════════════════════════════════════════════ */}
                  <tr
                    className={`border-t-2 ${
                      isProfit
                        ? "border-emerald-300 bg-emerald-50"
                        : "border-red-300 bg-red-50"
                    }`}
                  >
                    <td
                      className={`${FIRST_COL} sticky left-0 px-4 py-3 font-extrabold text-base border-r z-10 ${
                        isProfit
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-red-50 text-red-800 border-red-200"
                      }`}
                    >
                      Net Income
                    </td>
                    {periods.map((p) => {
                      const net = netIncomeTotals[p] ?? 0;
                      return (
                        <td
                          key={p}
                          className={`px-3 py-3 text-right font-bold text-sm ${
                            net >= 0 ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {fmtCurrency(net)}
                        </td>
                      );
                    })}
                    <td
                      className={`px-3 py-3 text-right font-extrabold text-sm border-l ${
                        isProfit
                          ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                          : "bg-red-100 text-red-800 border-red-200"
                      }`}
                    >
                      {fmtCurrency(grandNet)}
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-extrabold text-sm bg-blue-100 ${
                        grandNet >= 0 ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {fmtPct(grandNet, grandIncome)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Footer note */}
          {periods.length > 0 && (
            <div className="px-6 py-3 border-t border-gray-100 bg-gray-50 text-xs text-gray-400 flex items-center justify-between">
              <span>
                Click any amount to view transactions. Loan-type categories are excluded.
              </span>
              <span className="font-medium text-gray-500">
                {periods.length} {groupByLabel === "year" ? "year(s)" : groupByLabel === "week" ? "week(s)" : "month(s)"}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Empty state (before first fetch) */}
      {!reportData && !loading && !error && (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 py-20 text-center text-gray-400">
          <p className="font-medium text-base">No report generated yet</p>
          <p className="text-sm mt-1">
            Select a date range and click <strong>Refresh</strong> to generate the report.
          </p>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !reportData && (
        <div className="bg-white rounded-2xl border border-gray-200 py-16 text-center text-gray-400">
          <RefreshCw size={28} className="mx-auto mb-3 animate-spin text-blue-400" />
          <p className="text-sm">Loading report data…</p>
        </div>
      )}

      {/* Drill-down modal */}
      <DrillDownModal data={drillDown} onClose={() => setDrillDown(null)} />
    </div>
  );
}
