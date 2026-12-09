import { useEffect, useMemo, useState, type ElementType } from "react";
import { SectionLoading } from "../components/Loading";
import {
  ArrowRight,
  Search,
  Filter,
  Eye,
  X,
  Clock,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  Building2,
  UserRound,
  FileText,
  Send,
  RotateCcw,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ArrowRightLeft,
  MessageSquare,
} from "lucide-react";

import {
  getRegistryProgrammeChangeDashboard,
  getRegistryProgrammeChangeRequests,
  reviewProgrammeChangeRequest,
  type ProgrammeChangeRequest,
} from "../lib/api";

type RequestStatus =
  | "Awaiting Registry Review"
  | "Returned to Originating Department"
  | "Awaiting Receiving Department"
  | "Receiving Department Approved"
  | "Receiving Department Declined"
  | "Other";

type DepartmentRequest = {
  requestId: string;
  id: string;
  studentName: string;
  matricNumber: string;
  email: string;
  phone: string;
  level: string;
  programme: string;
  currentFaculty: string;
  currentDepartment: string;
  proposedFaculty: string;
  proposedDepartment: string;
  reason: string;
  hodName: string;
  hodComment: string;
  departmentApprovalDate: string;
  requestDate: string;
  status: RequestStatus;
  rawStatus: string;
  registryComment: string;
  reviews: ProgrammeChangeRequest["reviews"];
};

type ReviewDecision = "APPROVED" | "REJECTED";

const PAGE_SIZE = 10;

const formatDate = (date?: string | null) => {
  if (!date) return "Not provided";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const mapStatus = (status: string): RequestStatus => {
  switch (status) {
    case "AWAITING_REGISTRY_REVIEW":
      return "Awaiting Registry Review";

    case "AWAITING_RECEIVING_DEPARTMENT":
      return "Awaiting Receiving Department";

    case "RECEIVING_DEPARTMENT_APPROVED":
      return "Receiving Department Approved";

    case "RECEIVING_DEPARTMENT_DECLINED":
      return "Receiving Department Declined";

    case "REJECTED":
    case "RETURNED_TO_ORIGINATING_DEPARTMENT":
    case "RETURNED_TO_STUDENT":
      return "Returned to Originating Department";

    default:
      return "Other";
  }
};

const mapProgrammeChangeRequest = (
  request: ProgrammeChangeRequest
): DepartmentRequest => {
  const reviews = request.reviews ?? [];

  const registryReview = [...reviews]
    .reverse()
    .find((review) => review.stage === "REGISTRAR");

  const currentDepartmentReview = [...reviews]
    .reverse()
    .find((review) =>
      ["ORIGINATING_HOD", "CURRENT_HOD", "DEPARTMENT"].includes(
        review.stage
      )
    );

  const studentName = [
    request.student.first_name,
    request.student.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    requestId: request.id,
    id: request.request_number,
    studentName: studentName || "Not provided",
    matricNumber: request.student.matric_number || "Not provided",
    email: request.student.email || "Not provided",
    phone: request.student.phone_number || "Not provided",
    level: request.student.current_level
      ? `${request.student.current_level} Level`
      : "Not provided",

    programme: request.current_programme.name || "Not provided",

    currentFaculty:
      request.current_programme.department.faculty.name || "Not provided",

    currentDepartment:
      request.current_programme.department.name || "Not provided",

    proposedFaculty:
      request.requested_programme.department.faculty.name || "Not provided",

    proposedDepartment:
      request.requested_programme.department.name || "Not provided",

    reason: request.reason || "Not provided",

    hodName: "Not provided",
    hodComment: currentDepartmentReview?.comments || "",
    departmentApprovalDate: currentDepartmentReview?.reviewed_at
      ? formatDate(currentDepartmentReview.reviewed_at)
      : "Not provided",

    requestDate: formatDate(request.submitted_at),

    status: mapStatus(request.status),
    rawStatus: request.status,

    registryComment: registryReview?.comments || "",
    reviews,
  };
};

export default function ChangeOfDepartment() {
  const [requests, setRequests] = useState<DepartmentRequest[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedRequest, setSelectedRequest] =
    useState<DepartmentRequest | null>(null);

  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [decision, setDecision] = useState<ReviewDecision>("REJECTED");
  const [decisionComment, setDecisionComment] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalRequests, setTotalRequests] = useState(0);

  const [dashboard, setDashboard] = useState({
    total_requests: 0,
    awaiting_registry_review: 0,
    awaiting_receiving_department: 0,
    receiving_department_decisions: 0,
  });

  const [loading, setLoading] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      try {
        setDashboardLoading(true);

        const response = await getRegistryProgrammeChangeDashboard();

        if (!active) return;

        if (response.success && response.data) {
          setDashboard({
            total_requests: response.data.total_requests ?? 0,
            awaiting_registry_review:
              response.data.awaiting_registry_review ?? 0,
            awaiting_receiving_department:
              response.data.awaiting_receiving_department ?? 0,
            receiving_department_decisions:
              response.data.receiving_department_decisions ?? 0,
          });
        }
      } catch (err) {
        console.error("Programme change dashboard error:", err);
      } finally {
        if (active) setDashboardLoading(false);
      }
    };

    fetchDashboard();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  // Registry requests

useEffect(() => {
  let active = true;

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getRegistryProgrammeChangeRequests({
        page: currentPage,
        per_page: PAGE_SIZE,
        ...(statusFilter !== "All" && {
          status: statusFilter,
        }),
      });

      if (!active) return;

      if (response.success) {
        const mappedRequests = (response.data.items ?? []).map(
          mapProgrammeChangeRequest
        );

        setRequests(mappedRequests);
        setTotalRequests(response.data.total ?? 0);
      } else {
        setError(
          response.message || "Unable to load programme change requests."
        );
      }
    } catch (err) {
      console.error("Programme change requests error:", err);

      if (active) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load programme change requests."
        );
      }
    } finally {
      if (active) setLoading(false);
    }
  };

  fetchRequests();

  return () => {
    active = false;
  };
}, [currentPage, refreshKey, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(totalRequests / PAGE_SIZE));
useEffect(() => {
  if (currentPage > totalPages) {
    setCurrentPage(totalPages);
  }
}, [currentPage, totalPages]);

const filteredRequests = useMemo(() => {
  const searchValue = search.toLowerCase().trim();

  if (!searchValue) return requests;

  return requests.filter((item) => {
    return (
      item.studentName.toLowerCase().includes(searchValue) ||
      item.matricNumber.toLowerCase().includes(searchValue) ||
      item.id.toLowerCase().includes(searchValue) ||
      item.currentDepartment.toLowerCase().includes(searchValue) ||
      item.proposedDepartment.toLowerCase().includes(searchValue)
    );
  });
}, [requests, search]);

  const handleReview = async (
    request: DepartmentRequest,
    reviewDecision: ReviewDecision,
    comments: string
  ) => {
    try {
      setActionLoading(true);
      setError("");
      setActionMessage("");

      const response = await reviewProgrammeChangeRequest(
        request.requestId,
        {
          decision: reviewDecision,
          comments,
        }
      );

      if (!response.success) {
        throw new Error(
          response.message || "Unable to review this request."
        );
      }

      setSelectedRequest(null);
      setShowDecisionModal(false);
      setDecisionComment("");

      setActionMessage(
        reviewDecision === "APPROVED"
          ? `Request ${request.id} has been approved and forwarded for receiving department review.`
          : `Request ${request.id} has been rejected and returned for the next stage of the process.`
      );

      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      console.error("Programme change review error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "An error occurred while reviewing the request."
      );
    } finally {
      setActionLoading(false);
    }
  };

const openDecisionModal = (reviewDecision: ReviewDecision) => {
  setDecision(reviewDecision);
  setDecisionComment("");
  setShowDecisionModal(true);
};

const handleConfirmReview = async () => {
  if (!selectedRequest || !decisionComment.trim()) return;

  await handleReview(
    selectedRequest,
    decision,
    decisionComment.trim()
  );
};

  const closeDecisionModal = () => {
    setShowDecisionModal(false);
    setDecisionComment("");
  };

  return (
    <div className="space-y-7 pb-8">
      {/* Page Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#14263F]">
            Change of Department Requests
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Review and process student requests to change departments.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
          <ClipboardCheck size={17} className="text-[#B8901F]" />
          Registry Review
        </div>
      </section>

      {/* Workflow Information */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-800">
          Request Processing Workflow
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-4">
          {[
            {
              number: "01",
              title: "Student",
              description: "Submits request",
              icon: UserRound,
            },
            {
              number: "02",
              title: "Current Department",
              description: "HOD reviews and approves",
              icon: GraduationCap,
            },
            {
              number: "03",
              title: "Registry",
              description: "Verifies and forwards",
              icon: ClipboardCheck,
            },
            {
              number: "04",
              title: "Receiving Department",
              description: "Considers the request",
              icon: Building2,
            },
          ].map((step, index) => {
            const Icon = step.icon;

            return (
              <div key={step.number} className="relative">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#14263F]/5 text-[#14263F]">
                    <Icon size={19} />
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      STEP {step.number}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {step.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {step.description}
                    </p>
                  </div>
                </div>

                {index !== 3 && (
                  <ArrowRight
                    size={16}
                    className="absolute right-2 top-3 hidden text-slate-300 xl:block"
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-800">
            Request Overview
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Current status of departmental transfer requests.
          </p>
        </div>

        {dashboardLoading ? (
  <SectionLoading
    text="Loading request statistics..."
    className="col-span-full"
  />
) : (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard
      title="Total Requests"
      value={dashboard.total_requests}
      description="All programme change requests"
      icon={FileText}
      bg="bg-slate-100"
      color="text-slate-700"
    />

    <StatCard
      title="Awaiting Registry Review"
      value={dashboard.awaiting_registry_review}
      description="Require Registry attention"
      icon={Clock}
      bg="bg-amber-50"
      color="text-amber-700"
    />

    <StatCard
      title="Awaiting Receiving Department"
      value={dashboard.awaiting_receiving_department}
      description="Already forwarded"
      icon={Send}
      bg="bg-blue-50"
      color="text-blue-700"
    />

    <StatCard
      title="Receiving Department Decisions"
      value={dashboard.receiving_department_decisions}
      description="Decisions by receiving departments"
      icon={CheckCircle2}
      bg="bg-green-50"
      color="text-green-700"
    />
  </div>
)}
      </section>

      {/* Action Messages */}
      {actionMessage && (
        <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {actionMessage}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Request Directory */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold text-slate-800">
                Department Transfer Requests
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Review incoming requests and track their progress.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student or request..."
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#14263F] sm:w-64"
                />
              </div>

              <div className="relative">
                <Filter
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-600 outline-none focus:border-[#14263F] sm:w-60"
                >
                  <option value="All">All Request Statuses</option>

                  <option value="AWAITING_REGISTRY_REVIEW">
                    Awaiting Registry Review
                  </option>

                  <option value="RECEIVING_DEPARTMENT_APPROVED">
                    Receiving Department Approved
                  </option>
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-slate-50">
              <tr>
                {[
                  "Student",
                  "Request ID",
                  "Current Department",
                  "Proposed Department",
                  "Request Date",
                  "Status",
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
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12">
                    <SectionLoading text="Loading programme change requests..." />
                  </td>
                </tr>
              ) : (
                <>
                  {filteredRequests.map((request) => (
                    <tr
                      key={request.requestId}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-800">
                          {request.studentName}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {request.matricNumber}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-700">
                        {request.id}
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm text-slate-700">
                          {request.currentDepartment}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {request.currentFaculty}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-700">
                          {request.proposedDepartment}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {request.proposedFaculty}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        {request.requestDate}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge
                          status={request.status}
                          rawStatus={request.rawStatus}
                        />
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() => setSelectedRequest(request)}
                          title="Review request"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-[#14263F]"
                        >
                          <Eye size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredRequests.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-16 text-center">
                        <FileText
                          size={32}
                          className="mx-auto text-slate-300"
                        />

                        <p className="mt-3 text-sm font-medium text-slate-600">
                          No requests found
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

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Showing {totalRequests === 0
              ? 0
              : (currentPage - 1) * PAGE_SIZE + 1}–{Math.min(
                currentPage * PAGE_SIZE,
                totalRequests
              )} of {totalRequests} requests
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                setCurrentPage((page) => Math.max(1, page - 1))
              }
              disabled={currentPage === 1 || loading}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>

            <span className="flex h-8 min-w-8 items-center justify-center rounded-md bg-[#14263F] px-2 text-xs font-medium text-white">
              {currentPage} / {totalPages}
            </span>

            <button
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
              disabled={currentPage >= totalPages || loading}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* Request Details Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-[#14263F]">
                  Department Transfer Request
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Request ID: {selectedRequest.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedRequest(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-6 p-6">
              {/* Student Information */}
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <UserRound size={17} className="text-[#B8901F]" />
                  <h3 className="text-sm font-semibold text-slate-800">
                    Student Information
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-5 rounded-lg border border-slate-100 bg-slate-50/60 p-4 sm:grid-cols-2">
                  <Detail label="Student Name" value={selectedRequest.studentName} />
                  <Detail label="Matriculation Number" value={selectedRequest.matricNumber} />
                  <Detail label="Email Address" value={selectedRequest.email} />
                  <Detail label="Phone Number" value={selectedRequest.phone} />
                  <Detail label="Current Programme" value={selectedRequest.programme} />
                  <Detail label="Current Level" value={selectedRequest.level} />
                </div>
              </div>

              {/* Transfer Information */}
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <ArrowRightLeft size={17} className="text-[#B8901F]" />
                  <h3 className="text-sm font-semibold text-slate-800">
                    Department Transfer Details
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-100 p-4 sm:grid-cols-2">
                  <div className="rounded-lg bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-400">
                      CURRENT DEPARTMENT
                    </p>

                    <p className="mt-3 text-sm font-semibold text-slate-800">
                      {selectedRequest.currentDepartment}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {selectedRequest.currentFaculty}
                    </p>
                  </div>

                  <div className="rounded-lg bg-blue-50/60 p-4">
                    <p className="text-xs font-medium text-blue-600">
                      PROPOSED DEPARTMENT
                    </p>

                    <p className="mt-3 text-sm font-semibold text-slate-800">
                      {selectedRequest.proposedDepartment}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {selectedRequest.proposedFaculty}
                    </p>
                  </div>
                </div>
              </div>

              {/* Student's Reason */}
              <div>
                <div className="mb-3 flex items-center gap-2">
                  <MessageSquare size={17} className="text-[#B8901F]" />
                  <h3 className="text-sm font-semibold text-slate-800">
                    Student's Reason for Request
                  </h3>
                </div>

                <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-4">
                  <p className="text-sm leading-6 text-slate-600">
                    {selectedRequest.reason}
                  </p>
                </div>
              </div>

              {/* Originating Department Review */}
              <div>
                <div className="mb-3 flex items-center gap-2">
                  <CheckCircle2 size={17} className="text-green-600" />
                  <h3 className="text-sm font-semibold text-slate-800">
                    Current Department's Review
                  </h3>
                </div>

                <div className="rounded-lg border border-green-100 bg-green-50/50 p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-semibold text-slate-800">
                      {selectedRequest.hodName}
                    </p>

                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700">
                      <CheckCircle2 size={14} />
                      Department review
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    {selectedRequest.hodComment || "No department review comment was returned by the API."}
                  </p>

                  <p className="mt-3 text-xs text-slate-400">
                    Reviewed: {selectedRequest.departmentApprovalDate}
                  </p>
                </div>
              </div>

              {/* Complete Review History */}
<div>
  <div className="mb-3 flex items-center gap-2">
    <ClipboardCheck size={17} className="text-[#B8901F]" />
    <h3 className="text-sm font-semibold text-slate-800">
      Review History
    </h3>
  </div>

  {selectedRequest.reviews && selectedRequest.reviews.length > 0 ? (
    <div className="space-y-3">
      {selectedRequest.reviews.map((review, index) => (
        <div
          key={`${review.stage}-${review.reviewed_at ?? index}-${index}`}
          className="rounded-lg border border-slate-200 bg-slate-50/60 p-4"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                {review.stage.replace(/_/g, " ")}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {review.reviewed_at
                  ? `Reviewed: ${formatDate(review.reviewed_at)}`
                  : "Review date not provided"}
              </p>
            </div>

            <span
              className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
                review.decision === "APPROVED"
                  ? "bg-green-100 text-green-700"
                  : review.decision === "REJECTED"
                    ? "bg-red-100 text-red-700"
                    : "bg-amber-100 text-amber-700"
              }`}
            >
              {review.decision.replace(/_/g, " ")}
            </span>
          </div>

          <div className="mt-3">
            <p className="text-xs font-medium text-slate-400">
              REVIEW COMMENTS
            </p>

            <p className="mt-1 text-sm leading-6 text-slate-600">
              {review.comments || "No comments provided."}
            </p>
          </div>
        </div>
      ))}
    </div>
  ) : (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm text-slate-500">
        No review history is available for this request.
      </p>
    </div>
  )}
</div>

              {/* Status */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <div>
                  <p className="mb-2 text-xs text-slate-400">
                    CURRENT REQUEST STATUS
                  </p>

                  <StatusBadge
                    status={selectedRequest.status}
                    rawStatus={selectedRequest.rawStatus}
                  />
                </div>

                <div className="text-xs text-slate-400">
                  Submitted: {selectedRequest.requestDate}
                </div>
              </div>

              {/* Registry Actions */}
              {selectedRequest.rawStatus === "AWAITING_REGISTRY_REVIEW" && (
                <div className="rounded-lg border border-blue-100 bg-blue-50/40 p-4">
                  <h3 className="text-sm font-semibold text-slate-800">
                    Registry Actions
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Review the student's information and the originating
                    department's decision before processing this request.
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      onClick={() => openDecisionModal("APPROVED")}
                      disabled={actionLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#14263F] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#1E3A5F] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send size={16} />
                      {actionLoading ? "Processing..." : "Approve & Forward"}
                    </button>

                    <button
                      onClick={() => openDecisionModal("REJECTED")}
                      disabled={actionLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      <RotateCcw size={16} />
                      Reject & Return
                    </button>
                  </div>

                  <button
                    disabled
                    title="Waiting for confirmation of the backend endpoint"
                    className="mt-3 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-400"
                  >
                    <AlertCircle size={16} />
                    Return for Clarification (Not yet available)
                  </button>
                </div>
              )}

              {selectedRequest.rawStatus === "AWAITING_RECEIVING_DEPARTMENT" && (
                <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4">
                  <div className="flex items-start gap-3">
                    <Clock size={19} className="mt-0.5 text-blue-700" />
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">
                        Awaiting Receiving Department
                      </h3>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        This request has been forwarded to{" "}
                        {selectedRequest.proposedDepartment}. Registry can
                        monitor its progress while awaiting the department's
                        decision.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {(selectedRequest.status === "Receiving Department Approved" ||
                selectedRequest.status === "Receiving Department Declined") && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-sm font-semibold text-slate-800">
                    Receiving Department Decision
                  </h3>

                  <p className="mt-2 text-sm text-slate-600">
                    {selectedRequest.status === "Receiving Department Approved"
                      ? "The receiving department has approved this request."
                      : "The receiving department has declined this request."}
                  </p>
                </div>
              )}

              {selectedRequest.status === "Returned to Originating Department" && (
                <div className="rounded-lg border border-amber-100 bg-amber-50/50 p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle size={18} className="mt-0.5 text-amber-700" />

                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">
                        Returned Request
                      </h3>

                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        This request has been returned following a review
                        decision. Check the Registry comment for the reason.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={() => setSelectedRequest(null)}
                className="w-full rounded-lg border border-slate-200 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showDecisionModal && selectedRequest && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-[#14263F]">
                  {decision === "APPROVED" ? "Approve Request" : "Reject Request"}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {selectedRequest.id}
                </p>
              </div>

              <button
                onClick={closeDecisionModal}
                disabled={actionLoading}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                {decision === "APPROVED"
                ? "Approval comment"
                : "Reason for rejection"}
              </label>

              <textarea
                value={decisionComment}
                onChange={(e) => setDecisionComment(e.target.value)}
                rows={4}
              placeholder={
                  decision === "APPROVED"
                    ? "Enter your approval comment..."
                    : "Explain why this request is being rejected..."
                }
                className="w-full resize-none rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#14263F] focus:ring-2 focus:ring-[#14263F]/5"
              />

              <p className="mt-2 text-xs text-slate-400">
                This comment will be included in the Registry review.
              </p>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={closeDecisionModal}
                disabled={actionLoading}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmReview}
                disabled={!decisionComment.trim() || actionLoading}
                className={`rounded-lg px-4 py-2.5 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  decision === "APPROVED"
                    ? "bg-[#14263F] hover:bg-[#1E3A5F]"
                    : "bg-red-700 hover:bg-red-800"
                }`}
              >
                {actionLoading
                  ? "Processing..."
                  : decision === "APPROVED"
                    ? "Confirm Approval"
                    : "Confirm Rejection"}
              </button>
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
  icon: ElementType;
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

function StatusBadge({
  status,
  rawStatus,
}: {
  status: RequestStatus;
  rawStatus: string;
}) {
  const styles: Record<RequestStatus, string> = {
    "Awaiting Registry Review": "bg-amber-50 text-amber-700",
    "Returned to Originating Department": "bg-purple-50 text-purple-700",
    "Awaiting Receiving Department": "bg-blue-50 text-blue-700",
    "Receiving Department Approved": "bg-green-50 text-green-700",
    "Receiving Department Declined": "bg-red-50 text-red-700",
    Other: "bg-slate-100 text-slate-600",
  };

  const icons: Record<RequestStatus, ElementType> = {
    "Awaiting Registry Review": Clock,
    "Returned to Originating Department": RotateCcw,
    "Awaiting Receiving Department": Send,
    "Receiving Department Approved": CheckCircle2,
    "Receiving Department Declined": AlertCircle,
    Other: FileText,
  };

  const Icon = icons[status];

  const label =
    status === "Other"
      ? rawStatus.replace(/_/g, " ")
      : status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}
    >
      <Icon size={13} />
      {label}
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
        {value || "Not provided"}
      </p>
    </div>
  );
}
  