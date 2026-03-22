"use client";

import { useEffect, useRef, useState } from "react";

export default function UserAttendenceEdit({
  todayDate,
  todayEntry,
  onSave,
  isSaving,
  error,
}) {
  const inTimeRef = useRef(null);
  const outTimeRef = useRef(null);
  const [form, setForm] = useState({
    intime: "",
    outtime: "",
    weekoff: false,
    leave: false,
  });

  useEffect(() => {
    setForm({
      intime: todayEntry?.intime || "",
      outtime: todayEntry?.outtime || "",
      weekoff: Boolean(todayEntry?.weekoff),
      leave: Boolean(todayEntry?.leave),
    });
  }, [todayEntry]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCheckbox = (field, checked) => {
    if (field === "weekoff" && checked) {
      setForm((prev) => ({ ...prev, weekoff: true, leave: false, intime: "", outtime: "" }));
      return;
    }

    if (field === "leave" && checked) {
      setForm((prev) => ({ ...prev, leave: true, weekoff: false, intime: "", outtime: "" }));
      return;
    }

    setForm((prev) => ({ ...prev, [field]: checked }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSave(form);
  };

  const openTimePicker = (inputRef) => {
    const input = inputRef.current;
    if (!input || isSaving || form.weekoff || form.leave) {
      return;
    }

    if (typeof input.showPicker === "function") {
      input.showPicker();
      return;
    }

    input.focus();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded border p-3 sm:p-4">
      <h3 className="text-lg font-medium">Edit Today Attendance</h3>
      <p>Date: {todayDate}</p>
      <p className="text-sm text-gray-600">
        You can edit only today&apos;s in time and out time. Previous days are read-only.
      </p>

      <div className="space-y-2">
        <label className="block text-sm font-medium">In time</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            ref={inTimeRef}
            type="time"
            value={form.intime}
            onChange={(event) => handleChange("intime", event.target.value)}
            className="w-full rounded border px-3 py-2 text-base"
            disabled={isSaving || form.weekoff || form.leave}
            step="60"
          />
          <button
            type="button"
            className="rounded border px-3 py-2 sm:min-w-20"
            onClick={() => openTimePicker(inTimeRef)}
            disabled={isSaving || form.weekoff || form.leave}
          >
            Pick
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium">Out time</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            ref={outTimeRef}
            type="time"
            value={form.outtime}
            onChange={(event) => handleChange("outtime", event.target.value)}
            className="w-full rounded border px-3 py-2 text-base"
            disabled={isSaving || form.weekoff || form.leave}
            step="60"
          />
          <button
            type="button"
            className="rounded border px-3 py-2 sm:min-w-20"
            onClick={() => openTimePicker(outTimeRef)}
            disabled={isSaving || form.weekoff || form.leave}
          >
            Pick
          </button>
        </div>
      </div>

      <label className="flex items-center gap-2 py-1">
        <input
          type="checkbox"
          checked={form.weekoff}
          onChange={(event) => handleCheckbox("weekoff", event.target.checked)}
          disabled={isSaving}
        />
        Weekoff
      </label>

      <label className="flex items-center gap-2 py-1">
        <input
          type="checkbox"
          checked={form.leave}
          onChange={(event) => handleCheckbox("leave", event.target.checked)}
          disabled={isSaving}
        />
        Leave
      </label>

      <button
        type="submit"
        className="w-full rounded border px-3 py-2 text-base disabled:opacity-60 sm:w-auto"
        disabled={isSaving}
      >
        {isSaving ? "Saving..." : "Update Today"}
      </button>

      {error && <p className="text-red-600">{error}</p>}
    </form>
  );
}
