"use client";

import { useEffect, useMemo, useState } from "react";
import { getUserAttendance, saveTodayAttendance } from "@/page/Auth/Auth";
import UserAttendenceColumn from "./UserAttendenceColumn";
import UserAttendenceEdit from "./UserAttendenceEdit";
import UserAttendenceMark from "./UserAttendenceMark";

const getTodayDateKey = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const sortAttendanceByDateDesc = (items) =>
  [...items].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

export default function UserAttendenceDashbord({ currentUser, email }) {
  const [attendance, setAttendance] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const todayDate = getTodayDateKey();

  useEffect(() => {
    const loadAttendance = async () => {
      if (!email) {
        setAttendance([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setStatus({ type: "", message: "" });
      const result = await getUserAttendance(email);
      if (!result.ok) {
        setStatus({ type: "error", message: result.error });
        setIsLoading(false);
        return;
      }

      setAttendance(sortAttendanceByDateDesc(result.attendance || []));
      setIsLoading(false);
    };

    loadAttendance();
  }, [email]);

  const todayEntry = useMemo(
    () => attendance.find((item) => (item.date || "") === todayDate) || null,
    [attendance, todayDate]
  );

  const handleSaveToday = async (form) => {
    if (!currentUser || !email) {
      setStatus({ type: "error", message: "Please login first." });
      return { ok: false, error: "Please login first." };
    }

    setIsSaving(true);
    setStatus({ type: "", message: "" });

    const result = await saveTodayAttendance({
      uid: currentUser.uid,
      email,
      intime: form.intime,
      outtime: form.outtime,
      weekoff: form.weekoff,
      leave: form.leave,
    });

    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsSaving(false);
      return result;
    }

    setAttendance(sortAttendanceByDateDesc(result.attendance || []));
    setStatus({ type: "success", message: "Today attendance saved." });
    setIsSaving(false);
    return { ok: true };
  };

  if (isLoading) {
    return <p>Loading attendance...</p>;
  }

  return (
    <section className="space-y-3 rounded border p-3">
      <h3 className="text-lg font-medium">User Attendance</h3>
      <p className="text-sm text-gray-600">
        You can add or edit only today&apos;s in time and out time. Previous days are read-only.
      </p>

      {todayEntry ? (
        <UserAttendenceEdit
          todayDate={todayDate}
          todayEntry={todayEntry}
          onSave={handleSaveToday}
          isSaving={isSaving}
          error={status.type === "error" ? status.message : ""}
        />
      ) : (
        <UserAttendenceMark
          todayDate={todayDate}
          onSave={handleSaveToday}
          isSaving={isSaving}
          error={status.type === "error" ? status.message : ""}
        />
      )}

      {status.type === "success" && <p className="text-green-600">{status.message}</p>}

      <UserAttendenceColumn attendance={attendance} />
    </section>
  );
}
