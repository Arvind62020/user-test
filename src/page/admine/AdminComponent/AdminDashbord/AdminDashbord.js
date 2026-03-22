"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getAllUsersProfiles,
  getUserProfile,
  saveAnyUserProfile,
  watchAuthState,
} from "@/page/Auth/Auth";
import AdminEditeUserDetails from "../AdminEditUserDetails/AdminEditeUserDetails";
import AdmineTrackListAttendance from "../AdminTrackAttendance/AdmineTrackListAttendance";
import WorkingHour from "../AdminForUseWork/WorkingHour";

export default function AdminDashbord() {
  const [currentUser, setCurrentUser] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedUid, setSelectedUid] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const unsubscribe = watchAuthState((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!currentUser) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const profileResult = await getUserProfile(currentUser.uid, currentUser.email);

    if (!profileResult.ok) {
      setStatus({ type: "error", message: profileResult.error });
      setIsLoading(false);
      return;
    }

    setAdminProfile(profileResult.profile);

    const usersResult = await getAllUsersProfiles();
    if (!usersResult.ok) {
      setStatus({ type: "error", message: usersResult.error });
      setIsLoading(false);
      return;
    }

    const sortedUsers = [...usersResult.users].sort((a, b) =>
      (a.name || "").localeCompare(b.name || "")
    );
    setUsers(sortedUsers);

    if (sortedUsers.length > 0) {
      setSelectedUid((prev) => prev || sortedUsers[0].uid || sortedUsers[0].email);
    }

    setIsLoading(false);
  }, [currentUser]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const selectedUser = useMemo(
    () => users.find((user) => (user.uid || user.email) === selectedUid) || null,
    [users, selectedUid]
  );

  const handleSaveUser = async (updatedUser) => {
    setIsSaving(true);
    setStatus({ type: "", message: "" });

    const result = await saveAnyUserProfile({
      ...updatedUser,
      previousEmail: selectedUser?.email || "",
    });
    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsSaving(false);
      return result;
    }

    setUsers((prev) =>
      prev.map((item) =>
        (item.uid || item.email) === (updatedUser.uid || updatedUser.email)
          ? { ...item, ...updatedUser }
          : item
      )
    );

    setStatus({ type: "success", message: "User details updated." });
    setIsSaving(false);
    return { ok: true };
  };

  if (isLoading) {
    return <p>Loading admin dashboard...</p>;
  }

  if (!currentUser) {
    return <p>Please login as admin first.</p>;
  }

  if (adminProfile?.role !== "admin") {
    return <p>Access denied. Only admin can open this dashboard.</p>;
  }

  return (
    <section className="space-y-4">
      <div className="rounded border p-3 sm:p-4">
        <h2 className="text-xl font-semibold">Admin Dashboard</h2>
        <p className="mt-1 text-sm text-gray-600">Manage users and attendance from one place.</p>
        <div className="mt-3 inline-flex rounded border px-3 py-2 text-sm">
          Total Users: <span className="ml-1 font-semibold">{users.length}</span>
        </div>
      </div>

      {status.type === "error" && (
        <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-red-700">
          {status.message}
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(280px,360px)_1fr]">
        <div className="space-y-3 rounded border p-3 sm:p-4">
          <h3 className="font-medium">All Users</h3>
          {users.length === 0 ? (
            <p>No users found.</p>
          ) : (
            <ul className="max-h-[520px] space-y-2 overflow-auto pr-1">
              {users.map((user) => {
                const rowId = user.uid || user.email;
                const isSelected = selectedUid === rowId;
                return (
                  <li key={rowId}>
                    <button
                      type="button"
                      className={`w-full rounded border p-2 text-left text-sm transition ${
                        isSelected ? "border-black bg-gray-50" : "hover:bg-gray-50"
                      }`}
                      onClick={() => setSelectedUid(rowId)}
                    >
                      <p className="font-medium">{user.name || "No Name"}</p>
                      <p className="text-gray-700">{user.email || "No Email"}</p>
                      <p className="text-xs text-gray-600">Role: {user.role || "user"}</p>
                      <p className="text-xs text-gray-600">
                        ID: {user.role === "admin" ? user.adminId || user.email : user.userId || user.email}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="space-y-4">
          <AdminEditeUserDetails
            user={selectedUser}
            onSave={handleSaveUser}
            isSaving={isSaving}
            error={status.type === "error" ? status.message : ""}
          />
        </div>
      </div>

      <AdmineTrackListAttendance
        users={users}
        onRefresh={loadAdminData}
        selectedUserEmailFromAdmin={selectedUser?.email || ""}
      />

      <WorkingHour users={users} onRefresh={loadAdminData} />

      {status.type === "success" && (
        <p className="rounded border border-green-200 bg-green-50 px-3 py-2 text-green-700">
          {status.message}
        </p>
      )}
    </section>
  );
}
