import { useState } from "react";

const ModisoftData = () => {
    const [entries, setEntries] = useState([]);
    const [formData, setFormData] = useState({
        date: "",
        insideCash: "",
        insideCard: "",
        gasCash: "",
        gasCard: "",
    });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // calculate totals for current day
        const insideTotal =
            parseFloat(formData.insideCash || 0) + parseFloat(formData.insideCard || 0);
        const gasTotal =
            parseFloat(formData.gasCash || 0) + parseFloat(formData.gasCard || 0);
        const totalIncome = insideTotal + gasTotal;

        const newEntry = {
            ...formData,
            insideTotal,
            gasTotal,
            totalIncome,
        };

        // append new entry to table
        setEntries([...entries, newEntry]);

        // reset form
        setFormData({
            date: "",
            insideCash: "",
            insideCard: "",
            gasCash: "",
            gasCard: "",
        });
    };

    // cumulative total
    const grandTotal = entries.reduce((acc, entry) => acc + entry.totalIncome, 0);

    return (
        <div className="max-w-6xl mx-auto bg-white p-6 rounded-lg shadow">
            <h2 className="text-2xl font-semibold mb-6">Modisoft Daily Income Tracker</h2>

            {/* Form */}
            <form
                onSubmit={handleSubmit}
                className="grid grid-cols-2 gap-4 mb-6 border-b pb-6"
            >
                <div>
                    <label className="block font-medium text-gray-700 mb-1">Date</label>
                    <input
                        type="date"
                        name="date"
                        value={formData.date}
                        onChange={handleChange}
                        className="w-full border-gray-300 rounded-md shadow-sm p-2 focus:ring focus:ring-blue-200"
                        required
                    />
                </div>

                <div>
                    <label className="block font-medium text-gray-700 mb-1">
                        Inside Sales - Cash
                    </label>
                    <input
                        type="number"
                        name="insideCash"
                        value={formData.insideCash}
                        onChange={handleChange}
                        placeholder="0.00"
                        className="w-full border-gray-300 rounded-md shadow-sm p-2 focus:ring focus:ring-blue-200"
                    />
                </div>

                <div>
                    <label className="block font-medium text-gray-700 mb-1">
                        Inside Sales - Credit Card
                    </label>
                    <input
                        type="number"
                        name="insideCard"
                        value={formData.insideCard}
                        onChange={handleChange}
                        placeholder="0.00"
                        className="w-full border-gray-300 rounded-md shadow-sm p-2 focus:ring focus:ring-blue-200"
                    />
                </div>

                <div>
                    <label className="block font-medium text-gray-700 mb-1">
                        Gas Sales - Cash
                    </label>
                    <input
                        type="number"
                        name="gasCash"
                        value={formData.gasCash}
                        onChange={handleChange}
                        placeholder="0.00"
                        className="w-full border-gray-300 rounded-md shadow-sm p-2 focus:ring focus:ring-blue-200"
                    />
                </div>

                <div>
                    <label className="block font-medium text-gray-700 mb-1">
                        Gas Sales - Credit Card
                    </label>
                    <input
                        type="number"
                        name="gasCard"
                        value={formData.gasCard}
                        onChange={handleChange}
                        placeholder="0.00"
                        className="w-full border-gray-300 rounded-md shadow-sm p-2 focus:ring focus:ring-blue-200"
                    />
                </div>

                <div className="col-span-2 flex justify-end mt-2">
                    <button
                        type="submit"
                        className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
                    >
                        Add Entry
                    </button>
                </div>
            </form>

            {/* Table */}
            {entries.length > 0 && (
                <div>
                    <h3 className="text-lg font-semibold mb-2">Daily Entries</h3>
                    <table className="w-full border border-gray-200 text-sm">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="p-2 border">Date</th>
                                <th className="p-2 border">Inside Cash</th>
                                <th className="p-2 border">Inside Card</th>
                                <th className="p-2 border">Inside Total</th>
                                <th className="p-2 border">Gas Cash</th>
                                <th className="p-2 border">Gas Card</th>
                                <th className="p-2 border">Gas Total</th>
                                <th className="p-2 border font-semibold">Total Income</th>
                            </tr>
                        </thead>
                        <tbody>
                            {entries.map((entry, index) => (
                                <tr key={index} className="text-center">
                                    <td className="border p-2">{entry.date}</td>
                                    <td className="border p-2">{parseFloat(entry.insideCash).toLocaleString()}</td>
                                    <td className="border p-2">{parseFloat(entry.insideCard).toLocaleString()}</td>
                                    <td className="border p-2 font-medium text-gray-800">
                                        {entry.insideTotal.toLocaleString()}
                                    </td>
                                    <td className="border p-2">{parseFloat(entry.gasCash).toLocaleString()}</td>
                                    <td className="border p-2">{parseFloat(entry.gasCard).toLocaleString()}</td>
                                    <td className="border p-2 font-medium text-gray-800">
                                        {entry.gasTotal.toLocaleString()}
                                    </td>
                                    <td className="border p-2 font-semibold text-blue-600">
                                        {entry.totalIncome.toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {/* Grand Total */}
                    <div className="mt-4 text-right font-semibold text-lg text-blue-700">
                        Cumulative Total: ${grandTotal.toLocaleString()}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModisoftData;
