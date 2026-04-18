import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { payeesApi } from "../api/cashApi";
import { ArrowLeft } from "lucide-react";

export default function AddEditPayee() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    payee_type: "Employee",
  });
  const [error, setError] = useState("");

  // Load existing payee when editing
  const { data: existing } = useQuery({
    queryKey: ["payee", id],
    queryFn: () => payeesApi.getOne(Number(id)),
    enabled: isEdit,
  });

  useEffect(() => {
    if (existing) {
      setForm({
        first_name: existing.first_name,
        last_name: existing.last_name,
        payee_type: existing.payee_type,
      });
    }
  }, [existing]);

  const mutation = useMutation({
    mutationFn: (data) =>
      isEdit ? payeesApi.update(Number(id), data) : payeesApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payees"] });
      navigate("/payees");
    },
    onError: (err) => {
      setError(err.response?.data?.detail || "Failed to save payee");
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!form.first_name.trim() || !form.last_name.trim()) {
      setError("First name and last name are required");
      return;
    }
    mutation.mutate({
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      payee_type: form.payee_type,
    });
  };

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300";

  return (
    <div className="max-w-lg mx-auto">
      <button
        onClick={() => navigate("/payees")}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-5"
      >
        <ArrowLeft size={15} /> Back to Payees
      </button>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-7">
        <h1 className="text-xl font-bold text-gray-800 mb-6">
          {isEdit ? "Edit Payee" : "Add Payee"}
        </h1>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-4 py-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type switcher */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
            <div className="flex rounded-lg overflow-hidden border border-gray-200">
              {["Employee", "Vendor", "Contractor"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm({ ...form, payee_type: t })}
                  className={`flex-1 py-2 text-sm font-medium transition ${
                    form.payee_type === t
                      ? "bg-blue-600 text-white"
                      : "bg-white text-gray-500 hover:bg-gray-50"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* First Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              First Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="John"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              className={inputClass}
              required
            />
          </div>

          {/* Last Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Last Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Doe"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              className={inputClass}
              required
            />
          </div>

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-lg transition disabled:opacity-60"
          >
            {mutation.isPending ? "Saving..." : isEdit ? "Save Changes" : "Add Payee"}
          </button>
        </form>
      </div>
    </div>
  );
}
