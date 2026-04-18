import { useCompany } from "../contexts/CompanyContext";
import { Building2 } from "lucide-react";
import SearchableSelect from "./SearchableSelect";

const CompanySwitcher = () => {
    const { selectedCompany, companies, setSelectedCompany } = useCompany();

    if (companies.length === 0) {
        return (
            <div className="flex items-center gap-2 ml-auto">
                <Building2 size={18} className="text-gray-600" />
                <span className="text-sm text-gray-500">Loading companies...</span>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2 ml-auto">
            <Building2 size={18} className="text-gray-600" />
            <SearchableSelect
                value={selectedCompany || ""}
                onChange={(val) => { if (val) setSelectedCompany(parseInt(val)); }}
                options={companies.map((c) => ({ value: c.id, label: c.name }))}
                placeholder="Select Company"
                className="min-w-[160px] py-1.5"
            />
        </div>
    );
};

export default CompanySwitcher;

