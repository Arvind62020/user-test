"use client";

import { useEffect, useState } from "react";

export default function UserDetails({ profile, onSave, isSaving, error }) {
  const [form, setForm] = useState({
    name: "",
    address: "",
    roleNo: "",
  });
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setForm({
      name: profile?.name || "",
      address: profile?.address || "",
      roleNo: profile?.roleNo || "",
    });
  }, [profile]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const result = await onSave(form);
    if (result?.ok) {
      setIsEditing(false);
    }
  };

  return (
    <section className="space-y-3 rounded border p-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">User Details</h3>
        <button
          type="button"
          onClick={() => setIsEditing((prev) => !prev)}
          className="rounded border px-2 py-1"
        >
          {isEditing ? "Cancel" : "Edit"}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          value={profile?.userId || profile?.email || ""}
          placeholder="User ID"
          className="w-full rounded border px-3 py-2"
          disabled
        />

        <input
          type="text"
          value={form.name}
          onChange={(event) => handleChange("name", event.target.value)}
          placeholder="Name"
          className="w-full rounded border px-3 py-2"
          disabled={!isEditing || isSaving}
          required
        />

        <input
          type="text"
          value={form.address}
          onChange={(event) => handleChange("address", event.target.value)}
          placeholder="Address"
          className="w-full rounded border px-3 py-2"
          disabled={!isEditing || isSaving}
          required
        />

        <input
          type="text"
          value={form.roleNo}
          onChange={(event) => handleChange("roleNo", event.target.value)}
          placeholder="Role No"
          className="w-full rounded border px-3 py-2"
          disabled={!isEditing || isSaving}
          required
        />

        {isEditing && (
          <button
            type="submit"
            className="rounded border px-3 py-2 disabled:opacity-60"
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save Details"}
          </button>
        )}
      </form>

      {error && <p className="text-red-600">{error}</p>}
    </section>
  );
}
