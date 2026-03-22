"use client";

import { useEffect, useMemo, useState } from "react";
import { getUserProfile, saveUserProfile, watchAuthState } from "@/page/Auth/Auth";
import UserDetails from "../UserDetails/UserDetails";
import UserAttendenceDashbord from "../UserAttendence/UserAttendenceDashbord";

export default function UserDashbord() {
  const [currentUser, setCurrentUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const unsubscribe = watchAuthState((user) => {
      setCurrentUser(user);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const loadProfile = async () => {
      if (!currentUser) {
        setProfile(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setStatus({ type: "", message: "" });

      const result = await getUserProfile(currentUser.uid, currentUser.email);
      if (!result.ok) {
        setStatus({ type: "error", message: result.error });
        setIsLoading(false);
        return;
      }

      setProfile(result.profile);
      setIsLoading(false);
    };

    loadProfile();
  }, [currentUser]);

  const email = useMemo(() => currentUser?.email || profile?.email || "", [currentUser, profile]);

  const handleSave = async (form) => {
    if (!currentUser) {
      const result = { ok: false, error: "Please login first." };
      setStatus({ type: "error", message: result.error });
      return result;
    }

    setIsSaving(true);
    setStatus({ type: "", message: "" });

    const result = await saveUserProfile({
      uid: currentUser.uid,
      name: form.name,
      address: form.address,
      roleNo: form.roleNo,
      email,
      role: "user",
    });

    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsSaving(false);
      return result;
    }

    setProfile((prev) => ({
      ...(prev || {}),
      ...form,
      email,
      role: "user",
    }));
    setStatus({ type: "success", message: "Profile saved." });
    setIsSaving(false);
    return { ok: true };
  };

  if (isLoading) {
    return <p>Loading dashboard...</p>;
  }

  if (!currentUser) {
    return <p>Please login to open dashboard.</p>;
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">User Dashboard</h2>
      <p>Email: {email}</p>
      <p>User ID: {profile?.userId || email}</p>
      <UserDetails
        profile={profile}
        onSave={handleSave}
        isSaving={isSaving}
        error={status.type === "error" ? status.message : ""}
      />
      <UserAttendenceDashbord currentUser={currentUser} email={email} />
      {status.type === "success" && <p className="text-green-600">{status.message}</p>}
    </section>
  );
}
