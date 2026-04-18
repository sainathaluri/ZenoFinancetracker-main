import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { cashTxApi } from "../api/cashApi";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  ArrowRight,
  Building2,
} from "lucide-react";

const fmt = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n ?? 0);

const StatCard = ({ label, value, icon: Icon, color, bg }) => (
  <div className={`rounded-2xl p-6 ${bg} flex items-center gap-5 shadow-sm`}>
    <div className={`p-3 rounded-xl ${color} bg-white/60`}>
      <Icon size={26} />
    </div>
    <div>
      <p className="text-sm font-medium text-gray-600">{label}</p>
      <p className="text-2xl font-bold text-gray-800 mt-0.5">{fmt(value)}</p>
    </div>
  </div>
);

export default function CashWallet() {
  const navigate = useNavigate();
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const params = {};
  if (dateFrom) params.date_from = dateFrom;
  if (dateTo) params.date_to = dateTo;

  const { data: summary, isLoading } = useQuery({
    queryKey: ["cash-summary", dateFrom, dateTo],
    queryFn: () => cashTxApi.getSummary(params),
  });

  const totalIn = summary?.total_cash_in ?? 0;
  const totalOut = summary?.total_cash_out ?? 0;
  const net = summary?.net_balance ?? 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Cash Wallet</h1>
          <p className="text-gray-500 text-sm mt-1">
            Track cash in &amp; out across all business sources
          </p>
        </div>
        <button
          onClick={() => navigate("/record-cash")}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
        >
          <Plus size={16} /> Record Transaction
        </button>
      </div>

      {/* Date filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <label className="text-sm text-gray-600 font-medium">Filter by date:</label>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
        />
        <span className="text-gray-400">—</span>
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
        />
        {(dateFrom || dateTo) && (
          <button
            onClick={() => { setDateFrom(""); setDateTo(""); }}
            className="text-xs text-red-500 hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {/* Overview Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <StatCard
            label="Total Cash In"
            value={totalIn}
            icon={TrendingUp}
            color="text-emerald-600"
            bg="bg-emerald-50"
          />
          <StatCard
            label="Total Cash Out"
            value={totalOut}
            icon={TrendingDown}
            color="text-red-500"
            bg="bg-red-50"
          />
          <StatCard
            label="Net Balance"
            value={net}
            icon={Wallet}
            color={net >= 0 ? "text-blue-600" : "text-orange-500"}
            bg={net >= 0 ? "bg-blue-50" : "bg-orange-50"}
          />
        </div>
      )}

      {/* Per-source breakdown */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2">
            <Building2 size={18} className="text-blue-500" />
            Cash by Source / Business
          </h2>
          <button
            onClick={() => navigate("/cash-ledger")}
            className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
          >
            View Ledger <ArrowRight size={14} />
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : !summary?.by_source?.length ? (
          <div className="text-center py-16 text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
            <Wallet size={40} className="mx-auto mb-3 opacity-40" />
            <p className="font-medium">No transactions yet</p>
            <p className="text-sm mt-1">Record your first cash transaction to see the breakdown here.</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-left">
                  <th className="px-5 py-3 font-semibold text-gray-600">Source / Business</th>
                  <th className="px-5 py-3 font-semibold text-emerald-600 text-right">Cash In</th>
                  <th className="px-5 py-3 font-semibold text-red-500 text-right">Cash Out</th>
                  <th className="px-5 py-3 font-semibold text-blue-600 text-right">Net Balance</th>
                </tr>
              </thead>
              <tbody>
                {summary.by_source.map((src) => (
                  <tr
                    key={src.cash_source_id}
                    className="border-b last:border-0 border-gray-100 hover:bg-gray-50 transition"
                  >
                    <td className="px-5 py-4 font-medium text-gray-800">{src.cash_source_name}</td>
                    <td className="px-5 py-4 text-right text-emerald-600 font-medium">
                      {fmt(src.total_cash_in)}
                    </td>
                    <td className="px-5 py-4 text-right text-red-500 font-medium">
                      {fmt(src.total_cash_out)}
                    </td>
                    <td
                      className={`px-5 py-4 text-right font-bold ${
                        src.net_balance >= 0 ? "text-blue-600" : "text-orange-500"
                      }`}
                    >
                      {fmt(src.net_balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
              {/* Totals footer */}
              <tfoot>
                <tr className="bg-gray-50 border-t-2 border-gray-200 font-bold">
                  <td className="px-5 py-3 text-gray-700">All Sources</td>
                  <td className="px-5 py-3 text-right text-emerald-700">{fmt(totalIn)}</td>
                  <td className="px-5 py-3 text-right text-red-600">{fmt(totalOut)}</td>
                  <td
                    className={`px-5 py-3 text-right ${
                      net >= 0 ? "text-blue-700" : "text-orange-600"
                    }`}
                  >
                    {fmt(net)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Quick action links */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[
          { label: "Cash Ledger", path: "/cash-ledger", desc: "Full transaction history" },
          { label: "Payees", path: "/payees", desc: "Employees & vendors" },
          { label: "Record Cash", path: "/record-cash", desc: "New transaction" },
        ].map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className="text-left p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-sm transition"
          >
            <p className="font-semibold text-gray-700 text-sm">{item.label}</p>
            <p className="text-xs text-gray-400 mt-0.5">{item.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
