import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { payeesApi } from "../api/cashApi";
import { Plus, Search, Pencil, Trash2, Users, Briefcase, Wrench } from "lucide-react";
import SearchableSelect from "../components/SearchableSelect";

const TYPE_COLORS = {
  Employee: "bg-blue-100 text-blue-700",
  Vendor: "bg-purple-100 text-purple-700",
  Contractor: "bg-amber-100 text-amber-700",
};

const TYPE_ICONS = {
  Employee: <Users size={14} />,
  Vendor: <Briefcase size={14} />,
  Contractor: <Wrench size={14} />,
};

const TypeBadge = ({ type }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold ${
      TYPE_COLORS[type] ?? "bg-gray-100 text-gray-600"
    }`}
  >
    {TYPE_ICONS[type]}
    {type}
  </span>
);

export default function Payees() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("");

  const { data: payees = [], isLoading } = useQuery({
    queryKey: ["payees", filterType],
    queryFn: () =>
      payeesApi.getAll({
        ...(filterType && { payee_type: filterType }),
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => payeesApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payees"] }),
  });

  const filtered = payees.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.first_name.toLowerCase().includes(q) ||
      p.last_name.toLowerCase().includes(q)
    );
  });

  // Group by type
  const groups = ["Employee", "Vendor", "Contractor"];

  const handleDelete = (id) => {
    if (window.confirm("Delete this payee?")) deleteMutation.mutate(id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-800">Payees</h1>
        <button
          onClick={() => navigate("/payees/add")}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
        >
          <Plus size={15} /> Add Payee
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
          />
        </div>
        <SearchableSelect
          value={filterType}
          onChange={(val) => setFilterType(val)}
          options={[
            { value: "", label: "All Types" },
            { value: "Employee", label: "Employee" },
            { value: "Vendor", label: "Vendor" },
            { value: "Contractor", label: "Contractor" },
          ]}
          className="min-w-[140px]"
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {groups.map((g) => {
          const count = filtered.filter((p) => p.payee_type === g).length;
          return (
            <div key={g} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
              <p className="text-2xl font-bold text-gray-800">{count}</p>
              <p className="text-xs text-gray-500 mt-0.5">{g}s</p>
            </div>
          );
        })}
      </div>

      {/* Grouped list */}
      {isLoading ? (
        <div className="text-gray-400 text-center py-10">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
          <Users size={40} className="mx-auto mb-3 opacity-40" />
          <p className="font-medium">No payees found</p>
          <p className="text-sm mt-1">Add employees, vendors, or contractors to get started.</p>
        </div>
      ) : (
        groups.map((group) => {
          const rows = filtered.filter((p) => p.payee_type === group);
          if (!rows.length) return null;
          return (
            <div key={group}>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                {TYPE_ICONS[group]} {group}s ({rows.length})
              </h2>
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200 text-left text-gray-600 text-xs uppercase tracking-wide">
                      <th className="px-5 py-3">Name</th>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((p) => (
                      <tr
                        key={p.id}
                        className="border-b last:border-0 border-gray-100 hover:bg-gray-50 transition"
                      >
                        <td className="px-5 py-3 font-medium text-gray-800">
                          {p.first_name} {p.last_name}
                        </td>
                        <td className="px-5 py-3">
                          <TypeBadge type={p.payee_type} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => navigate(`/payees/edit/${p.id}`)}
                              className="text-gray-400 hover:text-blue-500 transition"
                              title="Edit"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => handleDelete(p.id)}
                              className="text-gray-400 hover:text-red-500 transition"
                              title="Delete"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
