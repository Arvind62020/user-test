"use client";

import { useEffect, useState } from "react";

export default function AdminEditeUserDetails({ user, onSave, isSaving, error }) {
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
    return (
      <section className="rounded border p-3 sm:p-4">
        <p>Select a user to view and edit details.</p>
      </section>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded border p-3 sm:p-4">
      <h3 className="text-lg font-medium">Edit User Details</h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 sm:col-span-2">
          <span className="text-sm text-gray-700">ID</span>
          <input
            type="text"
            value={
              form.role === "admin"
                ? form.adminId || form.email
                : form.userId || form.email
            }
            disabled
            className="w-full rounded border bg-gray-50 px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm text-gray-700">Name</span>
          <input
            type="text"
            value={form.name}
            onChange={(event) => handleChange("name", event.target.value)}
            placeholder="Name"
            className="w-full rounded border px-3 py-2"
            required
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm text-gray-700">Email</span>
          <input
            type="email"
            value={form.email}
            onChange={(event) => handleChange("email", event.target.value)}
            placeholder="Email"
            className="w-full rounded border px-3 py-2"
            required
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm text-gray-700">Role</span>
          <select
            value={form.role}
            onChange={(event) => handleChange("role", event.target.value)}
            className="w-full rounded border px-3 py-2"
          >
            <option value="user">user</option>
            <option value="admin">admin</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-sm text-gray-700">Role No</span>
          <input
            type="text"
            value={form.roleNo}
            onChange={(event) => handleChange("roleNo", event.target.value)}
            placeholder="Role No"
            className="w-full rounded border px-3 py-2"
            required
          />
        </label>

        <label className="space-y-1 sm:col-span-2">
          <span className="text-sm text-gray-700">Address</span>
          <input
            type="text"
            value={form.address}
            onChange={(event) => handleChange("address", event.target.value)}
            placeholder="Address"
            className="w-full rounded border px-3 py-2"
            required
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={isSaving}
        className="w-full rounded border px-3 py-2 disabled:opacity-60 sm:w-auto"
      >
        {isSaving ? "Saving..." : "Save"}
      </button>

      {error && <p className="text-red-600">{error}</p>}
    </form>
  );
}
