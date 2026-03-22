"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  adminBulkSetLeaveByDate,
  adminBulkSetUserAttendanceRange,
  adminMarkWeekoffForAllUsersByDate,
  adminUpdateUserAttendanceByDate,
} from "@/page/Auth/Auth";

const formatTimeWithMeridiem = (value) => {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) {
    return "-";
  }
  const [hourStr, minute] = value.split(":");
  const hour = Number(hourStr);
  if (Number.isNaN(hour)) {
    return value;
  }
  const meridiem = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(hour12).padStart(2, "0")}:${minute} ${meridiem}`;
};

const toCsvCell = (value) => `"${String(value ?? "").replaceAll("\"", "\"\"")}"`;

export default function AdmineTrackListAttendance({
  users,
  onRefresh,
  selectedUserEmailFromAdmin = "",
}) {
  const selectedDateRef = useRef(null);
  const inTimeRef = useRef(null);
  const outTimeRef = useRef(null);
  const bulkLeaveDateRef = useRef(null);
  const globalWeekoffDateRef = useRef(null);
  const rangeStartDateRef = useRef(null);
  const rangeEndDateRef = useRef(null);

  const userRoleUsers = useMemo(
    () => (users || []).filter((item) => (item.role || "user") === "user" && item.email),
    [users]
  );

  const [status, setStatus] = useState({ type: "", message: "" });
  const [isSaving, setIsSaving] = useState(false);
  const [selectedUserEmail, setSelectedUserEmail] = useState(userRoleUsers[0]?.email || "");
  const [selectedAttendanceDate, setSelectedAttendanceDate] = useState("");
  const [inTime, setInTime] = useState("");
  const [outTime, setOutTime] = useState("");
  const [markLeave, setMarkLeave] = useState(false);
  const [markWeekoff, setMarkWeekoff] = useState(false);

  const [bulkLeaveDate, setBulkLeaveDate] = useState("");
  const [bulkSelectedUsers, setBulkSelectedUsers] = useState([]);

  const [globalWeekoffDate, setGlobalWeekoffDate] = useState("");

  const [rangeUserEmail, setRangeUserEmail] = useState(userRoleUsers[0]?.email || "");
  const [rangeStartDate, setRangeStartDate] = useState("");
  const [rangeEndDate, setRangeEndDate] = useState("");
  const [rangeAction, setRangeAction] = useState("leave");

  const selectedUser = useMemo(
    () => userRoleUsers.find((item) => item.email === selectedUserEmail) || null,
    [selectedUserEmail, userRoleUsers]
  );

  const selectedUserAttendance = useMemo(
    () =>
      [...(selectedUser?.attendance || [])].sort((a, b) =>
        (b.date || "").localeCompare(a.date || "")
      ),
    [selectedUser]
  );

  useEffect(() => {
    const normalizedSelected = (selectedUserEmailFromAdmin || "").trim().toLowerCase();
    if (
      normalizedSelected &&
      userRoleUsers.some((user) => user.email === normalizedSelected)
    ) {
      setSelectedUserEmail(normalizedSelected);
      setRangeUserEmail((prev) => prev || normalizedSelected);
    }
  }, [selectedUserEmailFromAdmin, userRoleUsers]);

  useEffect(() => {
    if (!selectedUserEmail && userRoleUsers[0]?.email) {
      setSelectedUserEmail(userRoleUsers[0].email);
    }
    if (!rangeUserEmail && userRoleUsers[0]?.email) {
      setRangeUserEmail(userRoleUsers[0].email);
    }

    setBulkSelectedUsers((prev) =>
      prev.filter((email) => userRoleUsers.some((user) => user.email === email))
    );
  }, [rangeUserEmail, selectedUserEmail, userRoleUsers]);

  const toggleBulkUser = (email) => {
    setBulkSelectedUsers((prev) =>
      prev.includes(email) ? prev.filter((item) => item !== email) : [...prev, email]
    );
  };

  const resetMessage = () => setStatus({ type: "", message: "" });

  const handleSingleDaySave = async (event) => {
    event.preventDefault();
    if (!selectedUserEmail || !selectedAttendanceDate) {
      setStatus({ type: "error", message: "Select user and date first." });
      return;
    }

    setIsSaving(true);
    resetMessage();
    const result = await adminUpdateUserAttendanceByDate({
      email: selectedUserEmail,
      date: selectedAttendanceDate,
      intime: inTime,
      outtime: outTime,
      leave: markLeave,
      weekoff: markWeekoff,
    });
    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsSaving(false);
      return;
    }

    setStatus({ type: "success", message: "Attendance updated for selected day." });
    await onRefresh();
    setIsSaving(false);
  };

  const handleBulkLeave = async () => {
    if (!bulkLeaveDate || bulkSelectedUsers.length === 0) {
      setStatus({ type: "error", message: "Select date and users for bulk leave." });
      return;
    }

    setIsSaving(true);
    resetMessage();
    const result = await adminBulkSetLeaveByDate({
      date: bulkLeaveDate,
      userEmails: bulkSelectedUsers,
      leave: true,
    });
    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsSaving(false);
      return;
    }

    setStatus({ type: "success", message: "Bulk leave applied." });
    await onRefresh();
    setIsSaving(false);
  };

  const handleGlobalWeekoff = async () => {
    if (!globalWeekoffDate) {
      setStatus({ type: "error", message: "Select date for weekoff." });
      return;
    }

    setIsSaving(true);
    resetMessage();
    const result = await adminMarkWeekoffForAllUsersByDate({
      date: globalWeekoffDate,
    });
    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsSaving(false);
      return;
    }

    setStatus({
      type: "success",
      message: `Weekoff marked for ${result.affectedUsers || 0} users.`,
    });
    await onRefresh();
    setIsSaving(false);
  };

  const handleRangeAction = async () => {
    if (!rangeUserEmail || !rangeStartDate || !rangeEndDate) {
      setStatus({ type: "error", message: "Select user and start/end dates." });
      return;
    }

    setIsSaving(true);
    resetMessage();
    const result = await adminBulkSetUserAttendanceRange({
      email: rangeUserEmail,
      startDate: rangeStartDate,
      endDate: rangeEndDate,
      action: rangeAction,
    });
    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsSaving(false);
      return;
    }

    // After bulk apply, focus the same user in "Selected User Working List".
    setSelectedUserEmail(rangeUserEmail);
    setStatus({ type: "success", message: "Bulk range action applied for user." });
    await onRefresh();
    setIsSaving(false);
  };

  const exportAllUsersExcel = () => {
    const headers = [
      "Name",
      "Email",
      "Role",
      "Address",
      "RoleNo",
      "AttendanceDate",
      "InTime",
      "OutTime",
      "DayWorkingHours",
      "TotalWorkingHoursDay",
      "Overtime",
      "Weekoff",
      "Leave",
      "SiteId",
    ];

    const rows = [];
    for (const user of users || []) {
      const attendance = Array.isArray(user.attendance) ? user.attendance : [];
      if (attendance.length === 0) {
        rows.push([
          user.name || "",
          user.email || "",
          user.role || "",
          user.address || "",
          user.roleNo || "",
          "",
          "",
          "",
          user.workingHours || "08:00",
          "",
          "",
          "",
          "",
          "",
        ]);
      } else {
        for (const item of attendance) {
          rows.push([
            user.name || "",
            user.email || "",
            user.role || "",
            user.address || "",
            user.roleNo || "",
            item.date || "",
            item.intime || "",
            item.outtime || "",
            item.workingHours || user.workingHours || "08:00",
            item.totalWorkingHours || "",
            item.overtime || "",
            item.weekoff ? "Yes" : "No",
            item.leave ? "Yes" : "No",
            item.siteId || "",
          ]);
        }
      }
    }

    const csvContent = [headers, ...rows].map((row) => row.map(toCsvCell).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `all-users-attendance-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const openNativePicker = (inputRef) => {
    const input = inputRef?.current;
    if (!input || isSaving) {
      return;
    }

    if (typeof input.showPicker === "function") {
      input.showPicker();
      return;
    }

    input.focus();
  };

  return (
    <section className="space-y-4 rounded border p-3 sm:p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-lg font-semibold">Admin Track Attendance</h3>
        <button
          type="button"
          onClick={exportAllUsersExcel}
          className="w-full rounded border px-3 py-2 text-sm sm:w-auto"
        >
          Export All Users (Excel CSV)
        </button>
      </div>

      {status.type === "error" && <p className="text-red-600">{status.message}</p>}
      {status.type === "success" && <p className="text-green-600">{status.message}</p>}

      <form onSubmit={handleSingleDaySave} className="space-y-3 rounded border p-3 sm:p-4">
        <h4 className="font-medium">Edit Any User Attendance (Any Day)</h4>
        <div className="grid gap-2 sm:grid-cols-2">
          <select
            className="rounded border px-3 py-2"
            value={selectedUserEmail}
            onChange={(event) => setSelectedUserEmail(event.target.value)}
          >
            <option value="">Select user</option>
            {userRoleUsers.map((user) => (
              <option key={user.email} value={user.email}>
                {user.name || "No Name"} ({user.email})
              </option>
            ))}
          </select>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={selectedDateRef}
              type="date"
              className="w-full rounded border px-3 py-2 text-base"
              value={selectedAttendanceDate}
              onChange={(event) => setSelectedAttendanceDate(event.target.value)}
            />
            <button
              type="button"
              className="rounded border px-3 py-2 sm:min-w-20"
              onClick={() => openNativePicker(selectedDateRef)}
            >
              Pick
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={inTimeRef}
              type="time"
              className="w-full rounded border px-3 py-2 text-base"
              value={inTime}
              onChange={(event) => setInTime(event.target.value)}
              disabled={markLeave || markWeekoff}
              step="60"
            />
            <button
              type="button"
              className="rounded border px-3 py-2 sm:min-w-20"
              onClick={() => openNativePicker(inTimeRef)}
              disabled={markLeave || markWeekoff}
            >
              Pick
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={outTimeRef}
              type="time"
              className="w-full rounded border px-3 py-2 text-base"
              value={outTime}
              onChange={(event) => setOutTime(event.target.value)}
              disabled={markLeave || markWeekoff}
              step="60"
            />
            <button
              type="button"
              className="rounded border px-3 py-2 sm:min-w-20"
              onClick={() => openNativePicker(outTimeRef)}
              disabled={markLeave || markWeekoff}
            >
              Pick
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={markLeave}
              onChange={(event) => {
                setMarkLeave(event.target.checked);
                if (event.target.checked) {
                  setMarkWeekoff(false);
                  setInTime("");
                  setOutTime("");
                }
              }}
            />
            Leave
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={markWeekoff}
              onChange={(event) => {
                setMarkWeekoff(event.target.checked);
                if (event.target.checked) {
                  setMarkLeave(false);
                  setInTime("");
                  setOutTime("");
                }
              }}
            />
            Weekoff
          </label>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="w-full rounded border px-3 py-2 disabled:opacity-60 sm:w-auto"
        >
          {isSaving ? "Saving..." : "Save Attendance"}
        </button>
      </form>

      <div className="space-y-3 rounded border p-3">
        <h4 className="font-medium">Bulk Leave (Same Day, Multiple Users)</h4>
        <div className="grid gap-2 lg:grid-cols-[300px_1fr]">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={bulkLeaveDateRef}
              type="date"
              className="w-full rounded border px-3 py-2 text-base"
              value={bulkLeaveDate}
              onChange={(event) => setBulkLeaveDate(event.target.value)}
            />
            <button
              type="button"
              className="rounded border px-3 py-2 sm:min-w-20"
              onClick={() => openNativePicker(bulkLeaveDateRef)}
            >
              Pick
            </button>
          </div>
          <button
            type="button"
            onClick={handleBulkLeave}
            disabled={isSaving}
            className="w-full rounded border px-3 py-2 disabled:opacity-60 lg:w-auto"
          >
            Apply Leave to Selected Users
          </button>
        </div>

        <div className="max-h-48 overflow-auto rounded border p-2">
          <div className="mb-2 flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded border px-2 py-1 text-xs"
              onClick={() => setBulkSelectedUsers(userRoleUsers.map((user) => user.email))}
            >
              Select All
            </button>
            <button
              type="button"
              className="rounded border px-2 py-1 text-xs"
              onClick={() => setBulkSelectedUsers([])}
            >
              Clear
            </button>
          </div>

          <ul className="space-y-1">
            {userRoleUsers.map((user) => (
              <li key={user.email}>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={bulkSelectedUsers.includes(user.email)}
                    onChange={() => toggleBulkUser(user.email)}
                  />
                  <span className="text-sm">
                    {user.name || "No Name"} ({user.email})
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="space-y-3 rounded border p-3">
        <h4 className="font-medium">Mark Weekoff for All Users (Any Day)</h4>
        <div className="grid gap-2 lg:grid-cols-[300px_1fr]">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={globalWeekoffDateRef}
              type="date"
              className="w-full rounded border px-3 py-2 text-base"
              value={globalWeekoffDate}
              onChange={(event) => setGlobalWeekoffDate(event.target.value)}
            />
            <button
              type="button"
              className="rounded border px-3 py-2 sm:min-w-20"
              onClick={() => openNativePicker(globalWeekoffDateRef)}
            >
              Pick
            </button>
          </div>
          <button
            type="button"
            onClick={handleGlobalWeekoff}
            disabled={isSaving}
            className="w-full rounded border px-3 py-2 disabled:opacity-60 lg:w-auto"
          >
            Mark Weekoff for Everyone
          </button>
        </div>
      </div>

      <div className="space-y-3 rounded border p-3">
        <h4 className="font-medium">Bulk Action for One User (Multiple Days)</h4>
        <div className="grid gap-2 sm:grid-cols-2">
          <select
            className="rounded border px-3 py-2"
            value={rangeUserEmail}
            onChange={(event) => setRangeUserEmail(event.target.value)}
          >
            <option value="">Select user</option>
            {userRoleUsers.map((user) => (
              <option key={user.email} value={user.email}>
                {user.name || "No Name"} ({user.email})
              </option>
            ))}
          </select>

          <select
            className="rounded border px-3 py-2"
            value={rangeAction}
            onChange={(event) => setRangeAction(event.target.value)}
          >
            <option value="leave">Set Leave</option>
            <option value="weekoff">Set Weekoff</option>
            <option value="clear">Clear (Present)</option>
          </select>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={rangeStartDateRef}
              type="date"
              className="w-full rounded border px-3 py-2 text-base"
              value={rangeStartDate}
              onChange={(event) => setRangeStartDate(event.target.value)}
            />
            <button
              type="button"
              className="rounded border px-3 py-2 sm:min-w-20"
              onClick={() => openNativePicker(rangeStartDateRef)}
            >
              Pick
            </button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={rangeEndDateRef}
              type="date"
              className="w-full rounded border px-3 py-2 text-base"
              value={rangeEndDate}
              onChange={(event) => setRangeEndDate(event.target.value)}
            />
            <button
              type="button"
              className="rounded border px-3 py-2 sm:min-w-20"
              onClick={() => openNativePicker(rangeEndDateRef)}
            >
              Pick
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRangeAction}
          disabled={isSaving}
          className="w-full rounded border px-3 py-2 disabled:opacity-60 sm:w-auto"
        >
          Apply Range Action
        </button>
      </div>

      <div className="space-y-2 rounded border p-3 sm:p-4">
        <h4 className="font-medium">Selected User Working List</h4>
        {!selectedUser ? (
          <p className="text-sm text-gray-600">Select a user to view attendance rows.</p>
        ) : selectedUserAttendance.length === 0 ? (
          <p className="text-sm text-gray-600">No attendance found for this user.</p>
        ) : (
          <div className="space-y-2">
            <div className="space-y-2 md:hidden">
              {selectedUserAttendance.map((item) => (
                <article key={item.date} className="rounded border p-3 text-sm">
                  <p className="font-medium">{item.date || "-"}</p>
                  <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">
                    <p className="text-gray-600">In</p>
                    <p>{formatTimeWithMeridiem(item.intime)}</p>
                    <p className="text-gray-600">Out</p>
                    <p>{formatTimeWithMeridiem(item.outtime)}</p>
                    <p className="text-gray-600">Working Hrs</p>
                    <p>{item.workingHours || "-"}</p>
                    <p className="text-gray-600">Total Worked</p>
                    <p>{item.totalWorkingHours || "00:00"}</p>
                    <p className="text-gray-600">Leave</p>
                    <p>{item.leave ? "Yes" : "No"}</p>
                    <p className="text-gray-600">Weekoff</p>
                    <p>{item.weekoff ? "Yes" : "No"}</p>
                    <p className="text-gray-600">Site</p>
                    <p>{item.siteId || "-"}</p>
                  </div>
                  <button
                    type="button"
                    className="mt-2 w-full rounded border px-2 py-2 text-xs"
                    onClick={() => {
                      setSelectedAttendanceDate(item.date || "");
                      setInTime(item.intime || "");
                      setOutTime(item.outtime || "");
                      setMarkLeave(Boolean(item.leave));
                      setMarkWeekoff(Boolean(item.weekoff));
                    }}
                  >
                    Load to Edit
                  </button>
                </article>
              ))}
            </div>

            <div className="hidden max-h-64 overflow-auto rounded border md:block">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-3 py-2 text-left">Date</th>
                    <th className="px-3 py-2 text-left">In</th>
                    <th className="px-3 py-2 text-left">Out</th>
                    <th className="px-3 py-2 text-left">Working Hrs</th>
                    <th className="px-3 py-2 text-left">Total Worked</th>
                    <th className="px-3 py-2 text-left">Overtime</th>
                    <th className="px-3 py-2 text-left">Leave</th>
                    <th className="px-3 py-2 text-left">Weekoff</th>
                    <th className="px-3 py-2 text-left">Site</th>
                    <th className="px-3 py-2 text-left">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedUserAttendance.map((item) => (
                    <tr key={item.date} className="border-t">
                      <td className="px-3 py-2">{item.date || "-"}</td>
                      <td className="px-3 py-2">{formatTimeWithMeridiem(item.intime)}</td>
                      <td className="px-3 py-2">{formatTimeWithMeridiem(item.outtime)}</td>
                      <td className="px-3 py-2">{item.workingHours || "-"}</td>
                      <td className="px-3 py-2">{item.totalWorkingHours || "00:00"}</td>
                      <td className="px-3 py-2">{item.overtime || "00:00"}</td>
                      <td className="px-3 py-2">{item.leave ? "Yes" : "No"}</td>
                      <td className="px-3 py-2">{item.weekoff ? "Yes" : "No"}</td>
                      <td className="px-3 py-2">{item.siteId || "-"}</td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          className="rounded border px-2 py-1 text-xs"
                          onClick={() => {
                            setSelectedAttendanceDate(item.date || "");
                            setInTime(item.intime || "");
                            setOutTime(item.outtime || "");
                            setMarkLeave(Boolean(item.leave));
                            setMarkWeekoff(Boolean(item.weekoff));
                          }}
                        >
                          Load to Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
