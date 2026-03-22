"use client";

import { useEffect, useState } from "react";

export default function AdminDetails({ user, onSave, isSaving, error }) {
  const [form, setForm] = useState({
    uid: "",
    name: "",
    email: "",
    role: "user",
    userId: "",
    adminId: "",
    address: "",
    roleNo: "",
  });

  useEffect(() => {
    setForm({
      uid: user?.uid || "",
      name: user?.name || "",
      email: user?.email || "",
      role: user?.role || "user",
      userId: user?.userId || "",
      adminId: user?.adminId || "",
      address: user?.address || "",
      roleNo: user?.roleNo || "",
    });
  }, [user]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSave(form);
  };

  if (!user) {
    return <p>Select a user to view and edit details.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded border p-3">
      <h3 className="text-lg font-medium">Admin Details Editor</h3>

      <input
        type="text"
        value={
          form.role === "admin"
            ? form.adminId || form.email
            : form.userId || form.email
        }
        disabled
        className="w-full rounded border px-3 py-2"
      />

      <input
        type="text"
        value={form.name}
        onChange={(event) => handleChange("name", event.target.value)}
        placeholder="Name"
        className="w-full rounded border px-3 py-2"
        required
      />

      <input
        type="email"
        value={form.email}
        onChange={(event) => handleChange("email", event.target.value)}
        placeholder="Email"
        className="w-full rounded border px-3 py-2"
        required
      />

      <select
        value={form.role}
        onChange={(event) => handleChange("role", event.target.value)}
        className="w-full rounded border px-3 py-2"
      >
        <option value="user">user</option>
        <option value="admin">admin</option>
      </select>

      <input
        type="text"
        value={form.address}
        onChange={(event) => handleChange("address", event.target.value)}
        placeholder="Address"
        className="w-full rounded border px-3 py-2"
        required
      />

      <input
        type="text"
        value={form.roleNo}
        onChange={(event) => handleChange("roleNo", event.target.value)}
        placeholder="Role No"
        className="w-full rounded border px-3 py-2"
        required
      />

      <button type="submit" disabled={isSaving} className="rounded border px-3 py-2 disabled:opacity-60">
        {isSaving ? "Saving..." : "Save"}
      </button>

      {error && <p className="text-red-600">{error}</p>}
    </form>
  );
}
