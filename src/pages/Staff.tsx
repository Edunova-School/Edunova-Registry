import {useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useApiLoading } from "../hooks/useApiLoading";
import { SectionLoading } from "../components/Loading";
import {
    Users,
    UserPlus,
    Search,
    Filter,
    Building2,
    GraduationCap,
    BriefcaseBusiness,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    X,
    Eye,
    UserRound,
    Clock,
    CheckCircle2,
    AlertCircle,
    Mail,
  } from "lucide-react";
import {
  getRegistryStaffStatistics,
  getRegistryStaff,
  createRegistryStaff,
  resendRegistryStaffActivation,
  updateRegistryStaffStatus,
  getRegistryStaffFilterOptions,
  type RegistryFilterOptions,
  type RegistryStaffRecord,
} from "../lib/api";

type StaffCategory = "Academic" | "Non-Academic" | "Unspecified";

type StaffStatus = "Active" | "Pending Activation" | "Inactive";

type Staff = {
  id: string;
  staffProfileId: string;
  staffNumber: string;
  firstName: string;
  lastName: string;
  middleName: string;
  email: string;
  phone: string;
  category: StaffCategory;
  faculty: string;
  department: string;
  administrativeUnit: string;
  office: string;
  designation: string;
  employmentType: string;
  workLocation: string;
  status: StaffStatus;
  dateAdded: string;
};
const mapRegistryStaff = (record: RegistryStaffRecord): Staff => ({
  id: record.user_id,
  staffProfileId: record.staff_profile_id,
  staffNumber: record.staff_number,
  firstName: record.first_name,
  lastName: record.last_name,
  middleName: record.middle_name ?? "",
  email: record.email,
  phone: record.phone_number ?? "",
  category:
    record.staff_category === "ACADEMIC"
      ? "Academic"
      : record.staff_category === "NON_ACADEMIC"
        ? "Non-Academic"
        : "Unspecified",
  faculty: record.faculty ?? "",
  department: record.department ?? "",
  administrativeUnit: record.admin_unit ?? "",
  office: record.office_section ?? "",
  designation: record.job_title ?? "",
  employmentType: record.employment_type ?? "",
  workLocation: record.work_location ?? "",
  status:
    record.status === "ACTIVE"
      ? "Active"
      : record.status === "PENDING_ACTIVATION"
        ? "Pending Activation"
        : "Inactive",
  dateAdded: record.date_added
    ? new Date(record.date_added).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "",
});
  const emptyForm = {
    firstName: "",
    lastName: "",
    middleName: "",
    email: "",
    phone: "",
    category: "Academic" as StaffCategory,
    faculty: "",
    department: "",
    administrativeUnit: "",
    office: "",
    designation: "",
    employmentType: "",
    workLocation: "",
  };

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#14263F] focus:ring-2 focus:ring-[#14263F]/5";

//     const mapEmploymentType = (value: string): string => {
//   const employmentTypes: Record<string, string> = {
//     "Full-time": "FULL_TIME",
//     "Part-time": "PART_TIME",
//     Contract: "CONTRACT",
//     Temporary: "TEMPORARY",
//   };

//   return employmentTypes[value] ?? value.toUpperCase().replace(/-/g, "_");
// };
  export default function Staff() {
    const { isLoading } = useApiLoading();

const statisticsLoading = isLoading(
  "/registrar/staffs/statistics"
);

const directoryLoading = isLoading(
  "/registrar/staffs"
);

const filterOptionsLoading = isLoading(
  "/registrar/staffs/filter-options"
);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [currentPage, setCurrentPage] = useState(1);

  const [pagination, setPagination] = useState({ page: 1, per_page: 20, total: 0, pages: 1, has_next: false, has_previous: false,});
    const [staffStatistics, setStaffStatistics] = useState({
      total_staff: 0,
      academic_staff: 0,
      non_academic_staff: 0,
      pending_activation: 0,
    });
    const [filterOptions, setFilterOptions] = useState<RegistryFilterOptions | null>(null);
    const [resendingActivation, setResendingActivation] = useState(false);
    const [activationMessage, setActivationMessage] = useState("");
    const [statusUpdating, setStatusUpdating] = useState(false);
    const [statusError, setStatusError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");

    const [showForm, setShowForm] = useState(false);
    const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);

    const [form, setForm] = useState(emptyForm);
    const [successMessage, setSuccessMessage] = useState("");

    
    useEffect(() => {
      const fetchStatistics = async () => {
        try {
          const response = await getRegistryStaffStatistics();
          if (response.success) {
            setStaffStatistics(response.data);
          }
        } catch (error) {
          console.error("REGISTRY STAFF STATISTICS ERROR:", error);
          
        }
      };

      fetchStatistics();
}, [refreshKey]);
  useEffect(() => {
    const fetchStaff = async () => {
      try {
        const response = await getRegistryStaff({
          page: currentPage,
          per_page: 20,
          search: search.trim() || undefined,

          staff_category:
            categoryFilter === "Academic"
              ? "ACADEMIC"
              : categoryFilter === "Non-Academic"
                ? "NON_ACADEMIC"
                : undefined,

          status:
            statusFilter === "Active"
              ? "ACTIVE"
              : statusFilter === "Pending Activation"
                ? "PENDING_ACTIVATION"
                : statusFilter === "Inactive"
                  ? "INACTIVE"
                  : undefined,
        });
        if (response.success) {
          setPagination(response.data.pagination);
          const mappedStaff = response.data.staff.map(
            (record) => mapRegistryStaff(record)
          );

          setStaff(mappedStaff);
        }
      } catch (error) {
        console.error("REGISTRY STAFF DIRECTORY ERROR:", error);
      }
    };

    fetchStaff();
  }, [search, categoryFilter, statusFilter, currentPage, refreshKey]);
  useEffect(() => {
    setCurrentPage(1);
  }, [search, categoryFilter, statusFilter]);
useEffect(() => {
  const fetchFilterOptions = async () => {
    try {
      const response = await getRegistryStaffFilterOptions();
      if (response.success) {
        setFilterOptions(response.data);
      }
    } catch (error) {
      console.error("REGISTRY STAFF FILTER OPTIONS ERROR:", error);
    }
  };

  fetchFilterOptions();
},[]);
    const totalStaff = staffStatistics.total_staff;
const academicStaff = staffStatistics.academic_staff;
const nonAcademicStaff = staffStatistics.non_academic_staff;
const pendingStaff = staffStatistics.pending_activation;

const availableDepartments =
  filterOptions?.faculties.find(
    (faculty) => faculty.id === form.faculty
  )?.departments || [];

    const handleFormChange = (
      event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
      const { name, value } = event.target;

      setForm((previous) => {
        if (name === "faculty") {
          return {
            ...previous,
            faculty: value,
            department: "",
          };
        }

        return {
          ...previous,
          [name]: value,
        };
      });
    };

    const handleCategoryChange = (category: StaffCategory) => {
      setForm((previous) => ({
        ...previous,
        category,
        faculty: "",
        department: "",
      }));
    };

const handleCreateStaff = async (e: FormEvent) => {
  e.preventDefault();

  const commonFields = {
    first_name: form.firstName.trim(),
    last_name: form.lastName.trim(),
    email: form.email.trim(),
    phone_number: form.phone.trim(),
    job_title: form.designation.trim(),
    employment_type: form.employmentType,
    office_section: form.office.trim(),
    work_location: form.workLocation.trim(),
  };

  const payload =
    form.category === "Academic"
      ? {
          ...commonFields,
          middle_name: form.middleName.trim() || null,
          staff_category: "ACADEMIC" as const,
          faculty_id: form.faculty,
          department_id: form.department,
        }
      : {
          ...commonFields,
          staff_category: "NON_ACADEMIC" as const,
          admin_unit: form.administrativeUnit.trim(),
        };

  try {
    const response = await createRegistryStaff(payload);

    console.log("CREATE REGISTRY STAFF RESPONSE:", response);

    if (response.success) {
      const staffNumber = response.data.staff_profile.staff_number;

      closeForm();

      setSuccessMessage(
        `${response.message} Staff Number: ${staffNumber}`
      );

      setRefreshKey((prev) => prev + 1);
    }
  } catch (error) {
    console.error("CREATE REGISTRY STAFF ERROR:", error);
  }
};

    const closeForm = () => {
      setShowForm(false);
      setForm(emptyForm);
    };
    const handleStaffStatusUpdate = async () => {
  if (!selectedStaff || statusUpdating) return;

  const isActive = selectedStaff.status !== "Active";

  const action = isActive ? "reactivate" : "deactivate";

  const confirmed = window.confirm(
    `Are you sure you want to ${action} ${selectedStaff.firstName} ${selectedStaff.lastName}'s account?`
  );

  if (!confirmed) return;

  setStatusUpdating(true);
  setStatusError("");

  try {
    const response = await updateRegistryStaffStatus(
      selectedStaff.id,
      isActive
    );
    if (response.success === false) {
      throw new Error(response.message || "Unable to update staff status.");
    }

    setSelectedStaff(null);
    setRefreshKey((previous) => previous + 1);
  } catch (error) {
    console.error("STAFF STATUS UPDATE ERROR:", error);

    setStatusError(
      error instanceof Error
        ? error.message
        : "Unable to update staff status."
    );
  } finally {
    setStatusUpdating(false);
  }
};
const handleResendActivation = async () => {
  if (!selectedStaff || resendingActivation) return;

  setResendingActivation(true);
  setActivationMessage("");

  try {
    const response = await resendRegistryStaffActivation(selectedStaff.email);
    setActivationMessage(
      response.message || "Activation email sent successfully."
    );
  } catch (error) {
    console.error("RESEND ACTIVATION ERROR:", error);

    setActivationMessage(
      error instanceof Error
        ? error.message
        : "Unable to resend activation email."
    );
  } finally {
    setResendingActivation(false);
  }
};
    return (
      <div className="space-y-7 pb-8">

        {/* Page Header */}
        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#14263F]">
              Staff Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Register, manage and maintain university staff records.
            </p>
          </div>

          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#14263F] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#1E3A5F]"
          >
            <UserPlus size={17} />
            Register New Staff
          </button>
        </section>

        {/* Success Message */}
        {successMessage && (
          <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            {successMessage}
          </div>
        )}

        {/* Statistics */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-800">
              Staff Overview
            </h2>
            <span className="text-xs text-slate-400">Current Records</span>
          </div>

          {statisticsLoading ? (
        <SectionLoading
          text="Loading staff statistics..."
          className="col-span-full"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Staff"
              value={totalStaff}
              description="All registered staff members"
              icon={Users}
              bg="bg-blue-50"
              color="text-blue-700"
            />

            <StatCard
              title="Academic Staff"
              value={academicStaff}
              description="Teaching and research personnel"
              icon={GraduationCap}
              bg="bg-purple-50"
              color="text-purple-700"
            />

            <StatCard
              title="Non-Academic Staff"
              value={nonAcademicStaff}
              description="Administrative and support staff"
              icon={BriefcaseBusiness}
              bg="bg-amber-50"
              color="text-amber-700"
            />

            <StatCard
              title="Pending Activation"
              value={pendingStaff}
              description="Awaiting first account activation"
              icon={Clock}
              bg="bg-green-50"
              color="text-green-700"
            />
          </div>
          )}
        </section>

        {/* Staff Directory */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-semibold text-slate-800">
                  Staff Directory
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  View and manage registered university staff.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search staff..."
                    className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#14263F] sm:w-64"
                  />
                </div>

                <div className="relative">
                  <Filter
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-600 outline-none focus:border-[#14263F] sm:w-40"
                  >
                    <option value="All">All Categories</option>
                    <option value="Academic">Academic</option>
                    <option value="Non-Academic">Non-Academic</option>
                  </select>
                  <ChevronDown
                    size={15}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>

                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-3 pr-9 text-sm text-slate-600 outline-none focus:border-[#14263F] sm:w-40"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Pending Activation">Pending Activation</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                  <ChevronDown
                    size={15}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    "Staff Member",
                    "Staff Number",
                    "Department / Unit",
                    "Category",
                    "Status",
                    "Date Added",
                    "Action",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
  {directoryLoading ? (
    <tr>
      <td colSpan={7} className="px-5 py-12">
        <SectionLoading text="Loading staff records..." />
      </td>
    </tr>
  ) : (
    <>
                {staff.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#14263F]/5 text-xs font-semibold text-[#14263F]">
                          {item.firstName[0]}
                          {item.lastName[0]}
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {item.firstName} {item.lastName}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {item.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-slate-700">
                      {item.staffNumber}
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm text-slate-700">
                        {item.department || item.office || item.administrativeUnit || "Unassigned"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {item.faculty || item.administrativeUnit || item.workLocation || "No organizational assignment"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {item.category}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={item.status} />
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-500">
                      {item.dateAdded}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => setSelectedStaff(item)}
                        title="View staff details"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-[#14263F]"
                      >
                        <Eye size={17} />
                      </button>
                    </td>
                  </tr>
                ))}

                {staff.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <Users size={32} className="mx-auto text-slate-300" />
                      <p className="mt-3 text-sm font-medium text-slate-600">
                        No staff records found
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Try adjusting your search or filters.
                      </p>
                    </td>
                  </tr>
                )}
                </>
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Showing {staff.length} of {pagination.total} staff records
            </p>

          <div className="flex items-center gap-2">
            <button
                onClick={() => setCurrentPage((previous) => previous - 1)}
                disabled={!pagination.has_previous}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-400 disabled:opacity-50"
              >
                <ChevronLeft size={16} />
              </button>

            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#14263F] text-xs font-medium text-white">
              {pagination.page}
            </span>

            <button
              onClick={() => setCurrentPage((previous) => previous + 1)}
              disabled={!pagination.has_next}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-400 disabled:opacity-50"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>
      {/* Registration Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white shadow-xl">

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-[#14263F]">
                  Register New Staff
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Provide the staff member's personal and employment information.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="space-y-7 p-6">

              {/* Personal Information */}
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <UserRound size={17} className="text-[#B8901F]" />
                  <h3 className="text-sm font-semibold text-slate-800">
                    Personal Information
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <FormField label="First Name" required>
                    <input
                      name="firstName"
                      value={form.firstName}
                      onChange={handleFormChange}
                      placeholder="Enter first name"
                      required
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Last Name" required>
                    <input
                      name="lastName"
                      value={form.lastName}
                      onChange={handleFormChange}
                      placeholder="Enter last name"
                      required
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Middle Name">
                    <input
                      name="middleName"
                      value={form.middleName}
                      onChange={handleFormChange}
                      placeholder="Enter middle name"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Email Address" required>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleFormChange}
                      placeholder="staff@example.com"
                      required
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Phone Number" required>
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleFormChange}
                      placeholder="08012345678"
                      required
                      className={inputClass}
                    />
                  </FormField>
                </div>
              </div>

              <div className="border-t border-slate-100" />

              {/* Employment Information */}
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <BriefcaseBusiness size={17} className="text-[#B8901F]" />
                  <h3 className="text-sm font-semibold text-slate-800">
                    Employment Information
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <FormField label="Staff Category" required>
                    <select
                      value={form.category}
                      onChange={(e) =>
                        handleCategoryChange(e.target.value as StaffCategory)
                      }
                      className={inputClass}
                    >
                      <option value="Academic">Academic</option>
                      <option value="Non-Academic">Non-Academic</option>
                    </select>
                  </FormField>

                  <FormField label="Designation / Position" required>
                    <input
                      name="designation"
                      value={form.designation}
                      onChange={handleFormChange}
                      placeholder="e.g. Lecturer II, Technologist"
                      required
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Employment Type" required>
                    <select
                      name="employmentType"
                      value={form.employmentType}
                      onChange={handleFormChange}
                      className={inputClass}
                      required
                    >
                      <option value="">
                        {filterOptionsLoading ? "Loading employment types..." : "Select employment type"}</option>
                      {filterOptions?.employment_types.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </FormField>
                </div>
              </div>
              <div className="border-t border-slate-100" />
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <Building2 size={17} className="text-[#B8901F]" />
                  <h3 className="text-sm font-semibold text-slate-800">
                    Organizational Assignment
                  </h3>
                </div>

                <p className="mb-5 text-xs leading-5 text-slate-500">
                  Assign the staff member to the relevant faculty, department
                  or administrative unit. Non-academic staff may have no
                  specific organizational assignment.
                </p>

                {form.category === "Academic" && (
                  <div className="mb-4 rounded-lg border border-blue-100 bg-blue-50/60 p-3">
                    <p className="text-xs text-blue-800">
                      Academic staff must be assigned to a faculty and department.
                    </p>
                  </div>
                )}

                {form.category === "Non-Academic" && (
                  <div className="mb-4 rounded-lg border border-amber-100 bg-amber-50/60 p-3">
                    <p className="text-xs text-amber-800">
                      Non-academic staff can belong to a faculty or department,
                      an administrative unit, both where appropriate, or
                      remain unassigned.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

                  <FormField
                    label="Faculty"
                    required={form.category === "Academic"}
                  >
                    <select
                      name="faculty"
                      value={form.faculty}
                      onChange={handleFormChange}
                      required={form.category === "Academic"}
                      disabled={!filterOptions || filterOptionsLoading}
                      className={inputClass}
                    >
                      <option value="">Select faculty</option>

                      {filterOptions?.faculties.map((faculty) => (
                        <option key={faculty.id} value={faculty.id}>
                          {faculty.name}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField
                    label="Department"
                    required={form.category === "Academic"}
                  >
                    <select
                      name="department"
                      value={form.department}
                      onChange={handleFormChange}
                      required={form.category === "Academic"}
                      disabled={!form.faculty || !filterOptions}
                      className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400`}
                    >
                      <option value="">
                        {form.faculty
                          ? "Select department"
                          : "Select faculty first"}
                      </option>

                      {availableDepartments.map((department) => (
                        <option key={department.id} value={department.id}>
                          {department.name}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label="Administrative Unit">
                    <select
                      name="administrativeUnit"
                      value={form.administrativeUnit}
                      onChange={handleFormChange}
                      className={inputClass}
                    >
                      <option value="">No administrative unit</option>

                      {filterOptions?.admin_units.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label="Office / Section">
                    <input
                      name="office"
                      value={form.office}
                      onChange={handleFormChange}
                      placeholder="e.g. Departmental Office"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Work Location">
                    <input
                      name="workLocation"
                      value={form.workLocation}
                      onChange={handleFormChange}
                      placeholder="e.g. Senate Building"
                      className={inputClass}
                    />
                  </FormField>
                </div>
              </div>

              {/* Account Information */}
              <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-4">
                <div className="flex items-start gap-3">
                  <Mail size={19} className="mt-0.5 shrink-0 text-blue-700" />

                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      Staff Portal Account
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      The backend will automatically generate a unique staff
                      number and create the staff portal account using the
                      submitted email address. The staff member will receive
                      an email with instructions for accessing the Staff
                      Portal and setting their password.
                    </p>
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#14263F] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#1E3A5F]"
                >
                  <UserPlus size={16} />
                  Create Staff Record
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
      {/* Staff Details Modal */}
      {selectedStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-xl">

            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="font-semibold text-[#14263F]">
                  Staff Details
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Staff record information
                </p>
              </div>

              <button
                onClick={() => setSelectedStaff(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#14263F]/5 text-lg font-semibold text-[#14263F]">
                  {selectedStaff.firstName[0]}
                  {selectedStaff.lastName[0]}
                </div>

                <div>
                  <h3 className="font-semibold text-slate-800">
                    {selectedStaff.firstName}{" "}
                    {selectedStaff.middleName}{" "}
                    {selectedStaff.lastName}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {selectedStaff.designation}
                  </p>

                  <div className="mt-2">
                    <StatusBadge status={selectedStaff.status} />
                  </div>
                </div>
              </div>

              <div className="my-6 grid grid-cols-1 gap-5 border-y border-slate-100 py-5 sm:grid-cols-2">
                <Detail label="Staff Number" value={selectedStaff.staffNumber} />
                <Detail label="Staff Category" value={selectedStaff.category} />
                <Detail label="Email Address" value={selectedStaff.email} />
                <Detail label="Phone Number" value={selectedStaff.phone} />
                <Detail label="Faculty" value={selectedStaff.faculty} />
                <Detail label="Department" value={selectedStaff.department} />
                <Detail label="Administrative Unit" value={selectedStaff.administrativeUnit} />
                <Detail label="Office / Section" value={selectedStaff.office} />
                <Detail label="Designation" value={selectedStaff.designation} />
                <Detail label="Employment Type" value={selectedStaff.employmentType} />
                <Detail label="Work Location" value={selectedStaff.workLocation} />
                <Detail label="Date Added" value={selectedStaff.dateAdded} />
              </div>
                {selectedStaff.status === "Pending Activation" && (
                <button
                  onClick={handleResendActivation}
                  disabled={resendingActivation}
                  className="mb-3 w-full rounded-lg bg-amber-600 py-3 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  {resendingActivation ? "Sending..." : "Resend Activation Email"}
                </button>
              )}

              {activationMessage && (
                <p className="mb-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                  {activationMessage}
                </p>
              )}
              {statusError && (
                <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {statusError}
                </p>
              )}

            <div className="flex flex-col gap-3 sm:flex-row">
              {selectedStaff.status !== "Pending Activation" && (
                <button
                  onClick={handleStaffStatusUpdate}
                  disabled={statusUpdating}
                  className={`flex-1 rounded-lg py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60 ${
                    selectedStaff.status === "Active"
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {statusUpdating
                    ? "Updating..."
                    : selectedStaff.status === "Active"
                      ? "Deactivate Account"
                      : "Reactivate Account"}
                </button>
              )}

              <button
                onClick={() => setSelectedStaff(null)}
                className="flex-1 rounded-lg bg-[#14263F] py-3 text-sm font-medium text-white hover:bg-[#1E3A5F]"
              >
                Close
              </button>
            </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Reusable Components
function StatCard({
  title,
  value,
  description,
  icon: Icon,
  bg,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  bg: string;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <h3 className="mt-3 text-3xl font-semibold tracking-tight text-[#14263F]">
              {value.toLocaleString()}
            </h3>
        </div>

        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${bg}`}>
          <Icon size={21} className={color} />
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-400">{description}</p>
    </div>
  );
}

function FormField({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-medium text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

function StatusBadge({ status }: { status: StaffStatus }) {
  const styles: Record<StaffStatus, string> = {
    Active: "bg-green-50 text-green-700",
    "Pending Activation": "bg-amber-50 text-amber-700",
    Inactive: "bg-slate-100 text-slate-600",
  };

  const icons = {
    Active: CheckCircle2,
    "Pending Activation": Clock,
    Inactive: AlertCircle,
  };

  const Icon = icons[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}
    >
      <Icon size={13} />
      {status}
    </span>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-700">
        {value || "Not assigned"}
      </p>
    </div>
  );
}
