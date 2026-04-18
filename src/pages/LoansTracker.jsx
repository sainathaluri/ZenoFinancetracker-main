import { useState, useEffect } from "react";
import {
    Edit3,
    Trash2,
    Building2,
} from "lucide-react";
import { useCompany } from "../contexts/CompanyContext";
import { useApi } from "../hooks/useApi";

const LoansTracker = () => {
    const { selectedCompany } = useCompany();
    const { fetchWithAuth } = useApi();
    const [loading, setLoading] = useState(false);
    const [transactions, setTransactions] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    useEffect(() => {
        if (selectedCompany) {
            fetchTransactions();
        }
    }, [selectedCompany, startDate, endDate]);

    const fetchTransactions = async () => {
        if (!selectedCompany) {
            setTransactions([]);
            return;
        }
        
        setLoading(true);
        try {
            let url = `/api/loans/?company_id=${selectedCompany}`;
            if (startDate) {
                url += `&start_date=${startDate}`;
            }
            if (endDate) {
                url += `&end_date=${endDate}`;
            }
            const response = await fetchWithAuth(url);
            if (response && response.ok) {
                const data = await response.json();
                setTransactions(data || []);
            } else if (response) {
                console.error("Error fetching loan transactions:", response.status);
            }
        } catch (error) {
            console.error("Error fetching loan transactions:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleClearFilters = () => {
        setStartDate("");
        setEndDate("");
    };

    const handleUpdate = async (id) => {
        try {
            const response = await fetchWithAuth(`/api/loans/${id}`, {
                method: "PUT",
                body: JSON.stringify(editForm),
            });

            if (response && response.ok) {
                alert("Loan transaction updated successfully!");
                setEditingId(null);
                setEditForm({});
                fetchTransactions();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to update loan transaction"}`);
            }
        } catch (error) {
            console.error("Error updating loan transaction:", error);
            alert("Error updating loan transaction");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this loan transaction?")) {
            return;
        }

        // Optimistically remove from UI for instant feedback
        const originalTransactions = [...transactions];
        setTransactions(prev => prev.filter(t => t.id !== id));

        try {
            const response = await fetchWithAuth(`/api/loans/${id}`, {
                method: "DELETE",
            });

            if (!response || !response.ok) {
                // Restore on error
                setTransactions(originalTransactions);
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to delete loan transaction"}`);
            }
        } catch (error) {
            // Restore on error
            setTransactions(originalTransactions);
            console.error("Error deleting loan transaction:", error);
            alert("Error deleting loan transaction");
        }
    };

    const startEdit = (transaction) => {
        setEditingId(transaction.id);
        setEditForm({
            date: transaction.date || "",
            vendor: transaction.vendor || "",
            description: transaction.description || "",
            amount: transaction.amount || 0,
            category: transaction.category || "Uncategorized",
        });
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditForm({});
    };

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        try {
            // Handle date strings in YYYY-MM-DD format (from database)
            if (typeof dateString === 'string' && dateString.includes('-')) {
                const [year, month, day] = dateString.split('-');
                // Create date in local timezone to avoid timezone conversion issues
                const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                return date.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit'
                });
            }
            // Fallback for other formats
            const date = new Date(dateString);
            if (isNaN(date.getTime())) {
                return dateString;
            }
            return date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            });
        } catch {
            return dateString;
        }
    };

    const formatAmount = (amount) => {
        if (amount === null || amount === undefined) return "$0.00";
        const numAmount = typeof amount === 'number' ? amount : parseFloat(amount);
        if (isNaN(numAmount)) return "$0.00";
        // Preserve negative sign
        return numAmount.toLocaleString('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    };

    const formatCheckRef = (checkRef) => {
        if (!checkRef) return "N/A";
        // Remove .0 from whole numbers
        const str = String(checkRef);
        if (str.endsWith('.0')) {
            return str.slice(0, -2);
        }
        return str;
    };

    if (!selectedCompany) {
        return (
            <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                    <div className="text-center py-12">
                        <Building2 size={48} className="mx-auto mb-4 text-gray-400" />
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">Please Select a Company</h3>
                        <p className="text-gray-500">Select a company from the dropdown above to view loan transactions.</p>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-semibold text-gray-800">Loans Tracker</h2>
                </div>

                {/* Date Filter Section */}
                <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex items-center gap-4 flex-wrap">
                        <div className="flex items-center gap-2">
                            <label className="text-sm font-medium text-gray-700">Start Date:</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="border rounded-md p-2 text-sm"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <label className="text-sm font-medium text-gray-700">End Date:</label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="border rounded-md p-2 text-sm"
                            />
                        </div>
                        {(startDate || endDate) && (
                            <button
                                onClick={handleClearFilters}
                                className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm"
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>
                </div>

                {loading && transactions.length === 0 && (
                    <div className="text-blue-600 font-medium mb-4">Loading...</div>
                )}

                {transactions.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        No loan transactions found. Assign loan categories to transactions from Pending Transactions page.
                    </div>
                ) : (
                    <div className="overflow-x-auto" style={{
                        scrollbarWidth: 'thin',
                        scrollbarColor: '#cbd5e0 #f7fafc'
                    }}>
                        <style>{`
                            .overflow-x-auto::-webkit-scrollbar {
                                height: 12px;
                            }
                            .overflow-x-auto::-webkit-scrollbar-track {
                                background: #f7fafc;
                                border-radius: 6px;
                            }
                            .overflow-x-auto::-webkit-scrollbar-thumb {
                                background: #cbd5e0;
                                border-radius: 6px;
                                border: 2px solid #f7fafc;
                            }
                            .overflow-x-auto::-webkit-scrollbar-thumb:hover {
                                background: #a0aec0;
                            }
                        `}</style>
                        <table className="min-w-full border text-sm">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="text-left px-4 py-2">Date</th>
                                    <th className="text-left px-4 py-2">Check/Ref</th>
                                    <th className="text-left px-4 py-2">Description</th>
                                    <th className="text-right px-4 py-2">Amount ($)</th>
                                    <th className="text-center px-4 py-2">Category</th>
                                    <th className="text-center px-4 py-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((t) => (
                                    <tr
                                        key={t.id}
                                        className={`border-t hover:bg-gray-50 ${
                                            editingId === t.id ? "bg-blue-50" : ""
                                        }`}
                                    >
                                        {editingId === t.id ? (
                                            <>
                                                <td className="px-4 py-2 border">
                                                    <input
                                                        type="date"
                                                        value={editForm.date}
                                                        onChange={(e) =>
                                                            setEditForm({
                                                                ...editForm,
                                                                date: e.target.value,
                                                            })
                                                        }
                                                        className="border rounded p-1 w-full"
                                                    />
                                                </td>
                                                <td className="px-4 py-2 border">
                                                    {formatCheckRef(t.check_ref)}
                                                </td>
                                                <td className="px-4 py-2 border">
                                                    <input
                                                        type="text"
                                                        value={editForm.description}
                                                        onChange={(e) =>
                                                            setEditForm({
                                                                ...editForm,
                                                                description: e.target.value,
                                                            })
                                                        }
                                                        className="border rounded p-1 w-full"
                                                    />
                                                </td>
                                                <td className="px-4 py-2 border">
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        value={editForm.amount}
                                                        onChange={(e) =>
                                                            setEditForm({
                                                                ...editForm,
                                                                amount: parseFloat(e.target.value),
                                                            })
                                                        }
                                                        className="border rounded p-1 w-full"
                                                    />
                                                </td>
                                                <td className="px-4 py-2 border text-center">
                                                    {editForm.category}
                                                </td>
                                                <td className="px-4 py-2 border text-center space-x-2">
                                                    <button
                                                        onClick={() => handleUpdate(t.id)}
                                                        className="text-green-500 hover:text-green-700"
                                                        title="Save"
                                                    >
                                                        <Edit3 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={cancelEdit}
                                                        className="text-gray-500 hover:text-gray-700"
                                                        title="Cancel"
                                                    >
                                                        ×
                                                    </button>
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="px-4 py-2 border">
                                                    {formatDate(t.date)}
                                                </td>
                                                <td className="px-4 py-2 border">
                                                    {formatCheckRef(t.check_ref)}
                                                </td>
                                                <td className="px-4 py-2 border">
                                                    {t.description || t.vendor || "N/A"}
                                                </td>
                                                <td className="px-4 py-2 border text-right">
                                                    {formatAmount(t.amount)}
                                                </td>
                                                <td className="px-4 py-2 border text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <span>{t.category || "Uncategorized"}</span>
                                                        {t.status === "reviewed" && (
                                                            <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                                                                reviewed
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-2 border text-center space-x-2">
                                                    <button
                                                        onClick={() => startEdit(t)}
                                                        className="text-blue-500 hover:text-blue-700"
                                                        title="Edit"
                                                    >
                                                        <Edit3 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(t.id)}
                                                        className="text-red-500 hover:text-red-700"
                                                        title="Delete"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </td>
                                            </>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {transactions.length > 0 && (
                    <div className="mt-4 text-right font-semibold text-blue-700">
                        Total Loan Transactions: {transactions.length}
                    </div>
                )}
            </div>
        </main>
    );
};

export default LoansTracker;

