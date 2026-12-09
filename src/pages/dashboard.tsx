
import {
  Users,
  UserRound,
  Building2,
  Network,
  // FileCheck2,
  ArrowUpRight,
  ClipboardList,
  GraduationCap,
  ChevronRight,
  Activity,
  CalendarDays,
  Clock,
} from "lucide-react";
import { Link } from "react-router-dom";

const stats = [
  {
    title: "Total Students",
    value: "8,426",
    description: "Across all faculties and programmes",
    icon: Users,
    iconBg: "bg-blue-50",
    iconColor: "text-blue-700",
  },
  {
    title: "Total Staff",
    value: "386",
    description: "Academic and non-academic staff",
    icon: UserRound,
    iconBg: "bg-purple-50",
    iconColor: "text-purple-700",
  },
  {
    title: "Faculties",
    value: "8",
    description: "Active faculties",
    icon: Building2,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-700",
  },
  {
    title: "Departments",
    value: "32",
    description: "Across all faculties",
    icon: Network,
    iconBg: "bg-green-50",
    iconColor: "text-green-700",
  },
];

const pendingActions = [
  {
    title: "Pending Requests",
    description: "14 requests are awaiting Registry review.",
    count: "14",
    icon: ClipboardList,
    color: "text-blue-700",
    bg: "bg-blue-50",
    path: "/requests",
  },
  {
    title: "Change of Course Applications",
    description: "6 applications require your attention.",
    count: "06",
    icon: GraduationCap,
    color: "text-amber-700",
    bg: "bg-amber-50",
    path: "/change-of-course",
  },
];

const recentStudentRecords = [
  {
    name: "Daniel Adekunle",
    matricNumber: "2024/CSC/001",
    programme: "B.Sc. Computer Science",
    department: "Computer Science",
    update: "Programme information updated",
    time: "Today, 10:42 AM",
    initials: "DA",
    color: "bg-blue-50 text-blue-700",
  },
  {
    name: "Esther Oluwaseun",
    matricNumber: "2023/SWE/014",
    programme: "B.Sc. Software Engineering",
    department: "Software Engineering",
    update: "Student biodata updated",
    time: "Today, 9:15 AM",
    initials: "EO",
    color: "bg-purple-50 text-purple-700",
  },
  {
    name: "Samuel Adebayo",
    matricNumber: "2022/IT/028",
    programme: "B.Sc. Information Technology",
    department: "Information Technology",
    update: "Academic status updated",
    time: "Yesterday, 3:30 PM",
    initials: "SA",
    color: "bg-green-50 text-green-700",
  },
  {
    name: "Grace Oladipo",
    matricNumber: "2024/CSC/036",
    programme: "B.Sc. Computer Science",
    department: "Computer Science",
    update: "Student record verified",
    time: "Yesterday, 11:20 AM",
    initials: "GO",
    color: "bg-amber-50 text-amber-700",
  },
];

const quickLinks = [
  {
    title: "Student Records",
    description: "View and manage university student records.",
    icon: Users,
    path: "/students",
  },
  {
    title: "Staff Management",
    description: "Create and manage university staff accounts.",
    icon: UserRound,
    path: "/staff",
  },
  {
    title: "Requests & Approvals",
    description: "Review and process pending requests.",
    icon: ClipboardList,
    path: "/requests",
  },
  {
    title: "Academic Structure",
    description: "Manage faculties, departments and programmes.",
    icon: Building2,
    path: "/academic-structure",
  },
];

export default function Dashboard() {
  const activeSession = "2026/2027";
  const currentSemester = "First Semester";

  return (
    <div className="space-y-7 pb-8">

      {/* Active Academic Session */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays size={19} className="text-[#B8901F]" />
              <h2 className="text-sm font-semibold text-slate-800">
                Active Academic Session
              </h2>
            </div>

            <h3 className="mt-2 text-2xl font-semibold tracking-tight text-[#14263F]">
              {activeSession}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {currentSemester}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start rounded-full bg-green-50 px-3 py-2 text-xs font-medium text-green-700 sm:self-center">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            Currently Active
          </div>
        </div>
      </section>

      {/* Registry Statistics */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-800">
            University Statistics
          </h2>
          <span className="text-xs text-slate-400">
            Overview
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-500">
                      {stat.title}
                    </p>

                    <h3 className="mt-3 text-3xl font-semibold tracking-tight text-[#14263F]">
                      {stat.value}
                    </h3>
                  </div>

                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconBg}`}
                  >
                    <Icon size={21} className={stat.iconColor} />
                  </div>
                </div>

                <p className="mt-4 text-xs text-slate-400">
                  {stat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pending Actions */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-800">
              Pending Actions
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Items that require Registry attention
            </p>
          </div>

          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
            Action Required
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {pendingActions.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                to={item.path}
                className="flex items-center gap-3 rounded-lg border border-slate-100 p-4 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${item.bg}`}
                >
                  <Icon size={20} className={item.color} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-800">
                    {item.title}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#14263F]">
                    {item.count}
                  </span>

                  <ChevronRight size={17} className="text-slate-400" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recently Updated Student Records */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Activity size={18} className="text-[#14263F]" />

              <h2 className="font-semibold text-slate-800">
                Recently Updated Student Records
              </h2>
            </div>

            <p className="mt-1 text-xs text-slate-400">
              Latest changes to official university student records
            </p>
          </div>

          <Link
            to="/students"
            className="flex items-center gap-1 text-xs font-medium text-[#14263F] hover:text-[#B8901F]"
          >
            View all
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {recentStudentRecords.map((student) => (
            <div
              key={student.matricNumber}
              className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${student.color}`}
              >
                {student.initials}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-800">
                  {student.name}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {student.matricNumber} · {student.programme}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  {student.update}
                </p>
              </div>

              <div className="hidden shrink-0 items-center gap-1.5 text-xs text-slate-400 sm:flex">
                <Clock size={13} />
                {student.time}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Access */}
      <section>
        <div className="mb-4">
          <h2 className="font-semibold text-slate-800">
            Quick Access
          </h2>

          <p className="mt-1 text-xs text-slate-400">
            Frequently used Registry resources
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickLinks.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                to={item.path}
                className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#B8901F]/50 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#14263F]/5 text-[#14263F]">
                    <Icon size={20} />
                  </div>

                  <ArrowUpRight
                    size={17}
                    className="text-slate-300 transition group-hover:text-[#B8901F]"
                  />
                </div>

                <h3 className="mt-4 text-sm font-semibold text-slate-800">
                  {item.title}
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {item.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
