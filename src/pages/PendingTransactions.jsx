import { useState, useEffect } from "react";
import {
    Upload,
    Edit3,
    Trash2,
    Building2,
} from "lucide-react";
import SearchableSelect from "../components/SearchableSelect";
import { useCompany } from "../contexts/CompanyContext";
import { useApi } from "../hooks/useApi";
import { bankAccountsApi } from "../api/cashApi";

const PendingTransactions = () => {
    const { selectedCompany } = useCompany();
    const { fetchWithAuth } = useApi();
    const [transactions, setTransactions] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [excelLayout, setExcelLayout] = useState("amount"); // "amount" | "credit_debit"
    const [selectedBankAccount, setSelectedBankAccount] = useState("");
    const [bankAccounts, setBankAccounts] = useState([]);

    useEffect(() => {
        if (selectedCompany) {
            fetchPendingTransactions();
            fetchCategories();
            bankAccountsApi.getAll({ company_id: selectedCompany })
                .then(setBankAccounts)
                .catch(() => setBankAccounts([]));
        }
    }, [selectedCompany, startDate, endDate]);

    const fetchPendingTransactions = async () => {
        if (!selectedCompany) {
            setTransactions([]);
            return;
        }
        
        try {
            let url = `/api/pending-transactions/?company_id=${selectedCompany}`;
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
            }
        } catch (error) {
            console.error("Error fetching pending transactions:", error);
        }
    };

    const handleClearFilters = () => {
        setStartDate("");
        setEndDate("");
    };

    const fetchCategories = async () => {
        if (!selectedCompany) {
            setCategories([]);
            return;
        }
        
        try {
            const url = `/api/transaction-categories/?company_id=${selectedCompany}`;
            const response = await fetchWithAuth(url);
            if (response && response.ok) {
                const data = await response.json();
                setCategories(data || []);
            }
        } catch (error) {
            console.error("Error fetching categories:", error);
        }
    };

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
    };

    const handleUpload = async () => {
        if (!file) {
            alert("Please select an Excel file first");
            return;
        }

        if (!selectedCompany) {
            alert("Please select a company first");
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append("file", file);

        try {
            let url = `/api/pending-transactions/upload-excel?company_id=${selectedCompany}&layout=${excelLayout}`;
            if (selectedBankAccount) url += `&bank_account_id=${selectedBankAccount}`;
            const response = await fetchWithAuth(url, {
                method: "POST",
                body: formData,
            });

            if (response && response.ok) {
                const result = await response.json();
                alert(`Successfully uploaded: ${result.created} transactions created`);
                setFile(null);
                const fileInput = document.querySelector('input[type="file"]');
                if (fileInput) fileInput.value = "";
                await fetchPendingTransactions();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to upload file"}`);
            }
        } catch (error) {
            console.error("Error uploading file:", error);
            alert("Error uploading file");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this transaction?")) {
            return;
        }

        // Optimistically remove from UI for instant feedback
        const originalTransactions = [...transactions];
        setTransactions(prev => prev.filter(t => t.id !== id));

        try {
            const response = await fetchWithAuth(`/api/pending-transactions/${id}`, {
                method: "DELETE",
            });

            if (!response || !response.ok) {
                // Restore on error
                setTransactions(originalTransactions);
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to delete transaction"}`);
            }
        } catch (error) {
            // Restore on error
            setTransactions(originalTransactions);
            console.error("Error deleting transaction:", error);
            alert("Error deleting transaction");
        }
    };

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(new Set(transactions.map(t => t.id)));
        } else {
            setSelectedIds(new Set());
        }
    };

    const handleSelectOne = (id) => {
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };

    const handleBulkDelete = async () => {
        if (selectedIds.size === 0) {
            alert("Please select at least one transaction to delete");
            return;
        }

        if (!window.confirm(`Are you sure you want to delete ${selectedIds.size} transaction(s)?`)) {
            return;
        }

        // Optimistically remove from UI for instant feedback
        const originalTransactions = [...transactions];
        const idsToDelete = Array.from(selectedIds);
        setTransactions(prev => prev.filter(t => !idsToDelete.includes(t.id)));
        setSelectedIds(new Set());

        try {
            const deletePromises = idsToDelete.map(id =>
                fetchWithAuth(`/api/pending-transactions/${id}`, {
                    method: "DELETE",
                })
            );

            const results = await Promise.all(deletePromises);
            const failed = results.filter(r => !r || !r.ok);

            if (failed.length > 0) {
                // Restore on error
                setTransactions(originalTransactions);
                alert(`Failed to delete ${failed.length} transaction(s)`);
            }
        } catch (error) {
            // Restore on error
            setTransactions(originalTransactions);
            console.error("Error deleting transactions:", error);
            alert("Error deleting transactions");
        }
    };

    const handleChangeCategory = async (id, categoryName, transactionCategoryId) => {
        try {
            // Update category
            const updateResponse = await fetchWithAuth(`/api/pending-transactions/${id}`, {
                method: "PUT",
                body: JSON.stringify({ 
                    category: categoryName,
                    transaction_category_id: transactionCategoryId 
                }),
            });

            if (updateResponse && updateResponse.ok) {
                // Auto-save: Move to bank transactions with reviewed status
                const reviewResponse = await fetchWithAuth(`/api/pending-transactions/${id}/review`, {
                    method: "PATCH",
                });

                if (reviewResponse && reviewResponse.ok) {
                    // Remove from pending list
                    fetchPendingTransactions();
                } else {
                    console.error("Error reviewing transaction");
                }
            } else {
                const error = await updateResponse.json();
                console.error(`Error: ${error?.detail || "Failed to change category"}`);
            }
        } catch (error) {
            console.error("Error changing category:", error);
        }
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

    const formatCheckRef = (checkRef) => {
        if (!checkRef || checkRef === "N/A") return "N/A";
        // Remove .0 if it's a whole number
        try {
            const num = parseFloat(checkRef);
            if (!isNaN(num) && num % 1 === 0) {
                return num.toString();
            }
        } catch {
            // If not a number, return as is
        }
        return checkRef.toString();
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

    if (!selectedCompany) {
        return (
            <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                    <div className="text-center py-12">
                        <Building2 size={48} className="mx-auto mb-4 text-gray-400" />
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">Please Select a Company</h3>
                        <p className="text-gray-500">Select a company from the dropdown above to view transactions.</p>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-semibold text-gray-800">
                        Pending Transactions
                    </h2>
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

                {/* Excel Upload Section */}
                <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                    <h3 className="font-semibold mb-4 text-gray-800 flex items-center gap-2">
                        <Upload size={20} />
                        Upload Excel File
                    </h3>
                    <div className="flex flex-wrap items-center gap-4">
                        <input
                            type="file"
                            accept=".xlsx, .xls"
                            onChange={handleFileChange}
                            className="border rounded-md p-2 flex-1 min-w-[200px] max-w-md"
                        />
                        <SearchableSelect
                            value={selectedBankAccount}
                            onChange={(val) => setSelectedBankAccount(val)}
                            options={[
                                { value: "", label: "— Select Account —" },
                                ...bankAccounts.map((a) => ({ value: a.id, label: a.account_name })),
                            ]}
                            placeholder="— Select Account —"
                            className="min-w-[180px] py-1.5"
                        />
                        <div className="flex items-center gap-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="excelLayout"
                                    checked={excelLayout === "amount"}
                                    onChange={() => setExcelLayout("amount")}
                                    className="text-blue-600"
                                />
                                <span className="text-sm text-gray-700">Amount column</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="excelLayout"
                                    checked={excelLayout === "credit_debit"}
                                    onChange={() => setExcelLayout("credit_debit")}
                                    className="text-blue-600"
                                />
                                <span className="text-sm text-gray-700">Credit & Debit columns</span>
                            </label>
                        </div>
                        <button
                            onClick={handleUpload}
                            disabled={loading || !file}
                            className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                            <Upload size={18} />
                            {loading ? "Uploading..." : "Upload"}
                        </button>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">
                        {excelLayout === "amount"
                            ? "Excel file should contain columns: Date, Vendor/Description, Amount"
                            : "Excel file should contain columns: Date, Vendor/Description, Credit, Debit (credit = positive, debit = negative in Amount column)."}
                    </p>
                </div>

                {/* Transactions Table */}
                {transactions.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        No pending transactions. Upload an Excel file to get started.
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
                        {selectedIds.size > 0 && (
                            <div className="mb-4 flex items-center gap-4 p-3 bg-blue-50 rounded-lg">
                                <span className="text-sm font-medium text-blue-700">
                                    {selectedIds.size} transaction(s) selected
                                </span>
                                <button
                                    onClick={handleBulkDelete}
                                    className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 text-sm"
                                >
                                    Delete Selected
                                </button>
                                <button
                                    onClick={() => setSelectedIds(new Set())}
                                    className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600 text-sm"
                                >
                                    Clear Selection
                                </button>
                            </div>
                        )}
                        <table className="min-w-full border text-sm">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="text-left px-4 py-2">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.size === transactions.length && transactions.length > 0}
                                            onChange={handleSelectAll}
                                            className="cursor-pointer"
                                        />
                                    </th>
                                    <th className="text-left px-4 py-2">Date</th>
                                    <th className="text-left px-4 py-2">Account</th>
                                    <th className="text-left px-4 py-2">Check/Ref</th>
                                    <th className="text-left px-4 py-2">Description</th>
                                    <th className="text-left px-4 py-2">Bank Category</th>
                                    <th className="text-right px-4 py-2">Amount ($)</th>
                                    <th className="text-center px-4 py-2">Category</th>
                                    <th className="text-center px-4 py-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((t) => (
                                    <tr
                                        key={t.id}
                                        className="border-t hover:bg-gray-50"
                                    >
                                        <td className="px-4 py-2">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.has(t.id)}
                                                onChange={() => handleSelectOne(t.id)}
                                                className="cursor-pointer"
                                            />
                                        </td>
                                        <td className="px-4 py-2">
                                            {formatDate(t.date)}
                                        </td>
                                        <td className="px-4 py-2 text-gray-600">
                                            {t.bank_account?.account_name ?? "—"}
                                        </td>
                                        <td className="px-4 py-2">
                                            {formatCheckRef(t.check_ref)}
                                        </td>
                                        <td className="px-4 py-2" style={{ maxWidth: "300px", wordWrap: "break-word" }}>
                                            {t.description || t.vendor || "N/A"}
                                        </td>
                                        <td className="px-4 py-2">
                                            {t.bank_category || "N/A"}
                                        </td>
                                        <td className="px-4 py-2 text-right">
                                            {formatAmount(t.amount)}
                                        </td>
                                        <td className="px-4 py-2 text-center">
                                            <SearchableSelect
                                                value={t.transaction_category_id || ""}
                                                onChange={(val) => {
                                                    const categoryId = val ? parseInt(val) : null;
                                                    const selectedCategory = categories.find(c => c.id === categoryId);
                                                    handleChangeCategory(
                                                        t.id,
                                                        selectedCategory?.name || "Uncategorized",
                                                        categoryId
                                                    );
                                                }}
                                                options={[
                                                    { value: "", label: "Select Category" },
                                                    ...categories.map((c) => ({ value: c.id, label: c.name })),
                                                ]}
                                                placeholder="Select Category"
                                                className="min-w-[150px] py-1"
                                            />
                                        </td>
                                        <td className="px-4 py-2 text-center space-x-2">
                                            <button
                                                onClick={() => handleDelete(t.id)}
                                                className="text-red-500 hover:text-red-700"
                                                title="Delete"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {transactions.length > 0 && (
                    <div className="mt-4 text-right font-semibold text-blue-700">
                        Total Pending Transactions: {transactions.length}
                    </div>
                )}
            </div>
        </main>
    );
};

export default PendingTransactions;
