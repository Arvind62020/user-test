"use client";

import { useEffect, useMemo, useState } from "react";
import { adminSetUserSitesBulk, getAdminWorkConfig } from "@/page/Auth/Auth";

export default function AdminChageUserSite({ users, onRefresh }) {
  const [sites, setSites] = useState([]);
  const [mainSiteId, setMainSiteId] = useState("");
  const [temporarySiteId, setTemporarySiteId] = useState("");
  const [temporaryStartDate, setTemporaryStartDate] = useState("");
  const [temporaryEndDate, setTemporaryEndDate] = useState("");
  const [selectedUserEmails, setSelectedUserEmails] = useState([]);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const userRoleUsers = useMemo(
    () => (users || []).filter((item) => (item.role || "user") === "user" && item.email),
    [users]
  );

  useEffect(() => {
    const loadSites = async () => {
      setIsLoading(true);
      const result = await getAdminWorkConfig();
      if (!result.ok) {
        setStatus({ type: "error", message: result.error });
        setIsLoading(false);
        return;
      }

      const nextSites = result.config.sites || [];
      setSites(nextSites);
      if (nextSites[0]?.id) {
        setMainSiteId((prev) => prev || nextSites[0].id);
      }
      setIsLoading(false);
    };

    loadSites();
  }, []);

  useEffect(() => {
    setSelectedUserEmails((prev) =>
      prev.filter((email) => userRoleUsers.some((user) => user.email === email))
    );
  }, [userRoleUsers]);

  const toggleUserSelection = (email) => {
    setSelectedUserEmails((prev) =>
      prev.includes(email) ? prev.filter((item) => item !== email) : [...prev, email]
    );
  };

  const handleApplySites = async () => {
    if (!mainSiteId) {
      setStatus({ type: "error", message: "Select main site first." });
      return;
    }
    if (selectedUserEmails.length === 0) {
      setStatus({ type: "error", message: "Select at least one user." });
      return;
    }
    if ((temporaryStartDate && !temporaryEndDate) || (!temporaryStartDate && temporaryEndDate)) {
      setStatus({ type: "error", message: "Temporary site needs both start and end dates." });
      return;
    }

    setIsSaving(true);
    setStatus({ type: "", message: "" });

    const result = await adminSetUserSitesBulk({
      mainSiteId,
      temporarySiteId,
      temporaryStartDate,
      temporaryEndDate,
      userEmails: selectedUserEmails,
    });

    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsSaving(false);
      return;
    }

    setStatus({
      type: "success",
      message: `Sites updated for ${result.updatedUsers || 0} users.`,
    });
    setIsSaving(false);
    if (onRefresh) {
      await onRefresh();
    }
  };

  if (isLoading) {
    return <p>Loading site settings...</p>;
  }

  return (
    <section className="space-y-3 rounded border p-3">
      <h4 className="font-medium">Admin Change User Site</h4>
      <p className="text-sm text-gray-600">
        Attendance stores `siteId` every day. Temporary site is auto-used only within selected
        dates, then main site applies automatically.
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

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-sm text-gray-700">Main Site</span>
          <select
            className="w-full rounded border px-3 py-2"
            value={mainSiteId}
            onChange={(event) => setMainSiteId(event.target.value)}
          >
            <option value="">Select main site</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name} ({site.id})
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-sm text-gray-700">Temporary Site (Optional)</span>
          <select
            className="w-full rounded border px-3 py-2"
            value={temporarySiteId}
            onChange={(event) => setTemporarySiteId(event.target.value)}
          >
            <option value="">No temporary site</option>
            {sites
              .filter((site) => site.id !== mainSiteId)
              .map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name} ({site.id})
                </option>
              ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-sm text-gray-700">Temporary Start Date</span>
          <input
            type="date"
            className="w-full rounded border px-3 py-2"
            value={temporaryStartDate}
            onChange={(event) => setTemporaryStartDate(event.target.value)}
            disabled={!temporarySiteId}
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm text-gray-700">Temporary End Date</span>
          <input
            type="date"
            className="w-full rounded border px-3 py-2"
            value={temporaryEndDate}
            onChange={(event) => setTemporaryEndDate(event.target.value)}
            disabled={!temporarySiteId}
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded border px-2 py-1 text-xs"
          onClick={() => setSelectedUserEmails(userRoleUsers.map((user) => user.email))}
        >
          Select All Users
        </button>
        <button
          type="button"
          className="rounded border px-2 py-1 text-xs"
          onClick={() => setSelectedUserEmails([])}
        >
          Clear
        </button>
      </div>

      <div className="max-h-56 overflow-auto rounded border p-2">
        <ul className="space-y-1">
          {userRoleUsers.map((user) => (
            <li key={user.email}>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectedUserEmails.includes(user.email)}
                  onChange={() => toggleUserSelection(user.email)}
                />
                {user.name || "No Name"} ({user.email})
                <span className="ml-auto text-xs text-gray-500">
                  Main: {user.primarySiteId || "-"}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={handleApplySites}
        disabled={isSaving}
        className="w-full rounded border px-3 py-2 disabled:opacity-60 sm:w-auto"
      >
        {isSaving ? "Applying..." : "Apply Site Settings"}
      </button>
    </section>
  );
}
