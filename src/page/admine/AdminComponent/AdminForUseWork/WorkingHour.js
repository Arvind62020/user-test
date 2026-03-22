"use client";

import { useEffect, useState } from "react";
import {
  adminApplyWeekoffRulesToUsers,
  adminSetWorkingHoursForAllUsers,
  getAdminWorkConfig,
  saveAdminWorkConfig,
} from "@/page/Auth/Auth";
import AdminChageUserSite from "./AdminChageUserSite";

const WEEK_DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const createSiteIdFromName = (name) =>
  (name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export default function WorkingHour({ users, onRefresh }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const [monthlyWeekoffDates, setMonthlyWeekoffDates] = useState([]);
  const [weeklyWeekoffDays, setWeeklyWeekoffDays] = useState([]);
  const [sites, setSites] = useState([]);

  const [dateToAdd, setDateToAdd] = useState("");
  const [applyStartDate, setApplyStartDate] = useState("");
  const [applyEndDate, setApplyEndDate] = useState("");
  const [globalWorkingHours, setGlobalWorkingHours] = useState("08:00");

  const [siteDraft, setSiteDraft] = useState({ id: "", name: "", address: "" });
  const [siteEditId, setSiteEditId] = useState("");

  useEffect(() => {
    const loadConfig = async () => {
      setIsLoading(true);
      const result = await getAdminWorkConfig();
      if (!result.ok) {
        setStatus({ type: "error", message: result.error });
        setIsLoading(false);
        return;
      }

      setMonthlyWeekoffDates(result.config.monthlyWeekoffDates || []);
      setWeeklyWeekoffDays(result.config.weeklyWeekoffDays || []);
      setSites(result.config.sites || []);
      setIsLoading(false);
    };

    loadConfig();
  }, []);

  useEffect(() => {
    if (!users?.length) {
      return;
    }
    const firstHour = users.find((item) => item?.workingHours)?.workingHours || "08:00";
    setGlobalWorkingHours(firstHour);
  }, [users]);

  const saveConfig = async (nextMonthlyDates, nextWeeklyDays, nextSites) => {
    setIsSaving(true);
    setStatus({ type: "", message: "" });

    const result = await saveAdminWorkConfig({
      monthlyWeekoffDates: nextMonthlyDates,
      weeklyWeekoffDays: nextWeeklyDays,
      sites: nextSites,
    });

    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsSaving(false);
      return false;
    }

    setMonthlyWeekoffDates(result.config.monthlyWeekoffDates || []);
    setWeeklyWeekoffDays(result.config.weeklyWeekoffDays || []);
    setSites(result.config.sites || []);
    setStatus({ type: "success", message: "Settings saved." });
    setIsSaving(false);
    return true;
  };

  const handleAddMonthlyDate = async () => {
    if (!dateToAdd) {
      setStatus({ type: "error", message: "Select date first." });
      return;
    }
    const nextDates = [...new Set([...monthlyWeekoffDates, dateToAdd])].sort();
    const saved = await saveConfig(nextDates, weeklyWeekoffDays, sites);
    if (saved) {
      setDateToAdd("");
    }
  };

  const handleRemoveMonthlyDate = async (date) => {
    const nextDates = monthlyWeekoffDates.filter((item) => item !== date);
    await saveConfig(nextDates, weeklyWeekoffDays, sites);
  };

  const handleToggleWeeklyDay = async (day) => {
    const nextDays = weeklyWeekoffDays.includes(day)
      ? weeklyWeekoffDays.filter((item) => item !== day)
      : [...weeklyWeekoffDays, day];
    await saveConfig(monthlyWeekoffDates, nextDays, sites);
  };

  const handleSaveSite = async () => {
    const name = siteDraft.name.trim();
    if (!name) {
      setStatus({ type: "error", message: "Site name is required." });
      return;
    }

    const id = (siteDraft.id || "").trim() || createSiteIdFromName(name);
    if (!id) {
      setStatus({ type: "error", message: "Could not generate site id." });
      return;
    }

    let nextSites = [...sites];
    if (siteEditId) {
      nextSites = nextSites.map((site) =>
        site.id === siteEditId ? { id, name, address: siteDraft.address.trim() } : site
      );
    } else {
      if (nextSites.some((site) => site.id === id)) {
        setStatus({ type: "error", message: "Site id already exists." });
        return;
      }
      nextSites.push({ id, name, address: siteDraft.address.trim() });
    }

    const saved = await saveConfig(monthlyWeekoffDates, weeklyWeekoffDays, nextSites);
    if (saved) {
      setSiteEditId("");
      setSiteDraft({ id: "", name: "", address: "" });
    }
  };

  const handleEditSite = (site) => {
    setSiteEditId(site.id);
    setSiteDraft({ id: site.id, name: site.name, address: site.address || "" });
  };

  const handleDeleteSite = async (siteId) => {
    const nextSites = sites.filter((site) => site.id !== siteId);
    const saved = await saveConfig(monthlyWeekoffDates, weeklyWeekoffDays, nextSites);
    if (saved) {
      setSiteEditId("");
      setSiteDraft({ id: "", name: "", address: "" });
    }
  };

  const handleApplyWeekoffRules = async () => {
    if (!applyStartDate || !applyEndDate) {
      setStatus({ type: "error", message: "Select start and end date." });
      return;
    }

    setIsSaving(true);
    setStatus({ type: "", message: "" });
    const result = await adminApplyWeekoffRulesToUsers({
      monthlyWeekoffDates,
      weeklyWeekoffDays,
      startDate: applyStartDate,
      endDate: applyEndDate,
    });
    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsSaving(false);
      return;
    }

    setStatus({
      type: "success",
      message: `Applied weekoff rules to ${result.affectedUsers || 0} users.`,
    });
    setIsSaving(false);
    if (onRefresh) {
      await onRefresh();
    }
  };

  const handleSetWorkingHoursForAll = async () => {
    if (!globalWorkingHours) {
      setStatus({ type: "error", message: "Select working hours first." });
      return;
    }

    setIsSaving(true);
    setStatus({ type: "", message: "" });
    const result = await adminSetWorkingHoursForAllUsers({
      workingHours: globalWorkingHours,
    });
    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsSaving(false);
      return;
    }

    setStatus({
      type: "success",
      message: `Working hours updated to ${result.workingHours} for ${result.updatedUsers || 0} users.`,
    });
    setIsSaving(false);
    if (onRefresh) {
      await onRefresh();
    }
  };

  if (isLoading) {
    return <p>Loading work settings...</p>;
  }

  return (
    <section className="space-y-4 rounded border p-3 sm:p-4">
      <h3 className="text-lg font-semibold">Admin Work Settings</h3>
      <p className="text-sm text-gray-600">
        Manage monthly/weekly weekoff rules, site list, and bulk site assignment.
      </p>

      {status.type === "error" && (
        <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-red-700">
          {status.message}
        </p>
      )}
      {status.type === "success" && (
        <p className="rounded border border-green-200 bg-green-50 px-3 py-2 text-green-700">
          {status.message}
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="space-y-3 rounded border p-3">
          <h4 className="font-medium">Monthly Weekoff Dates</h4>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="date"
              className="w-full rounded border px-3 py-2"
              value={dateToAdd}
              onChange={(event) => setDateToAdd(event.target.value)}
            />
            <button
              type="button"
              onClick={handleAddMonthlyDate}
              disabled={isSaving}
              className="rounded border px-3 py-2 disabled:opacity-60"
            >
              Add Date
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {monthlyWeekoffDates.length === 0 ? (
              <p className="text-sm text-gray-600">No monthly weekoff dates set.</p>
            ) : (
              monthlyWeekoffDates.map((date) => (
                <button
                  key={date}
                  type="button"
                  onClick={() => handleRemoveMonthlyDate(date)}
                  className="rounded border px-2 py-1 text-xs"
                  title="Remove date"
                >
                  {date} x
                </button>
              ))
            )}
          </div>
        </div>

        <div className="space-y-3 rounded border p-3">
          <h4 className="font-medium">Weekly Weekoff Days</h4>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {WEEK_DAYS.map((day) => (
              <label key={day} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={weeklyWeekoffDays.includes(day)}
                  onChange={() => handleToggleWeeklyDay(day)}
                  disabled={isSaving}
                />
                {day}
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded border p-3">
        <h4 className="font-medium">Working Hours For All Users</h4>
        <p className="text-sm text-gray-600">
          Admin can set day working hours for all users. Overtime and total worked hours are
          recalculated day-wise.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="time"
            className="rounded border px-3 py-2"
            value={globalWorkingHours}
            step="60"
            onChange={(event) => setGlobalWorkingHours(event.target.value)}
          />
          <button
            type="button"
            onClick={handleSetWorkingHoursForAll}
            disabled={isSaving}
            className="rounded border px-3 py-2 disabled:opacity-60"
          >
            Apply For All Users
          </button>
        </div>
      </div>

      <div className="space-y-3 rounded border p-3">
        <h4 className="font-medium">Apply Weekoff Rules to All Users</h4>
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            type="date"
            className="rounded border px-3 py-2"
            value={applyStartDate}
            onChange={(event) => setApplyStartDate(event.target.value)}
          />
          <input
            type="date"
            className="rounded border px-3 py-2"
            value={applyEndDate}
            onChange={(event) => setApplyEndDate(event.target.value)}
          />
        </div>
        <button
          type="button"
          onClick={handleApplyWeekoffRules}
          disabled={isSaving}
          className="w-full rounded border px-3 py-2 disabled:opacity-60 sm:w-auto"
        >
          Apply Weekoff Rules
        </button>
      </div>

      <div className="space-y-4">
        <div className="space-y-3 rounded border p-3">
          <h4 className="font-medium">Sites (Array Management)</h4>
          <div className="space-y-2">
            <input
              type="text"
              className="w-full rounded border px-3 py-2"
              placeholder="Site ID (optional, auto from name)"
              value={siteDraft.id}
              onChange={(event) =>
                setSiteDraft((prev) => ({ ...prev, id: event.target.value }))
              }
            />
            <input
              type="text"
              className="w-full rounded border px-3 py-2"
              placeholder="Site Name"
              value={siteDraft.name}
              onChange={(event) =>
                setSiteDraft((prev) => ({ ...prev, name: event.target.value }))
              }
            />
            <input
              type="text"
              className="w-full rounded border px-3 py-2"
              placeholder="Site Address"
              value={siteDraft.address}
              onChange={(event) =>
                setSiteDraft((prev) => ({ ...prev, address: event.target.value }))
              }
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={handleSaveSite}
                disabled={isSaving}
                className="rounded border px-3 py-2 disabled:opacity-60"
              >
                {siteEditId ? "Update Site" : "Add Site"}
              </button>
              {siteEditId && (
                <button
                  type="button"
                  onClick={() => {
                    setSiteEditId("");
                    setSiteDraft({ id: "", name: "", address: "" });
                  }}
                  className="rounded border px-3 py-2"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {sites.length === 0 ? (
              <p className="text-sm text-gray-600">No sites added yet.</p>
            ) : (
              sites.map((site) => (
                <div
                  key={site.id}
                  className="flex flex-col gap-2 rounded border p-2 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium">{site.name}</p>
                    <p className="text-gray-600">{site.id}</p>
                    <p className="text-gray-600">{site.address || "-"}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="rounded border px-2 py-1 text-xs"
                      onClick={() => handleEditSite(site)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="rounded border px-2 py-1 text-xs"
                      onClick={() => handleDeleteSite(site.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <AdminChageUserSite users={users} onRefresh={onRefresh} />
      </div>
    </section>
  );
}
