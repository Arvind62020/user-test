import { auth, db, firebaseConfigError } from "@/lib/firebase";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

const getFriendlyError = (error) => {
  const code = error?.code || "";

  const messages = {
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/invalid-credential": "Invalid login credentials.",
    "auth/email-already-in-use": "This email is already in use.",
    "auth/weak-password": "Password should be at least 6 characters.",
    "auth/network-request-failed":
      "Network error. Check your internet connection.",
    "permission-denied":
      "Firestore permission denied. Update Firestore Rules to allow this operation on users/{emailDocId}.",
    "firestore/permission-denied":
      "Firestore permission denied. Update Firestore Rules to allow this operation on users/{emailDocId}.",
    "unauthenticated": "You must be logged in to perform this action.",
    "firestore/unauthenticated": "You must be logged in to perform this action.",
  };

  return messages[code] || `Operation failed (${code || "unknown-error"}).`;
};

const getConfigErrorResponse = () => {
  if (!firebaseConfigError) {
    return null;
  }

  return {
    ok: false,
    error: `${firebaseConfigError}. Please set these in .env.local and restart dev server.`,
  };
};

export function watchAuthState(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }

  return onAuthStateChanged(auth, callback);
}

export async function loginWithEmail(email, password) {
  const configError = getConfigErrorResponse();
  if (configError || !auth) {
    return configError || { ok: false, error: "Firebase auth is not configured." };
  }

  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return { ok: true, user: result.user };
  } catch (error) {
    return { ok: false, error: getFriendlyError(error) };
  }
}

export async function loginWithRole(email, password, expectedRole) {
  const loginResult = await loginWithEmail(email, password);
  if (!loginResult.ok) {
    return loginResult;
  }

  const profileResult = await getUserProfile(
    loginResult.user.uid,
    loginResult.user.email
  );
  if (!profileResult.ok) {
    await signOut(auth);
    return { ok: false, error: profileResult.error };
  }

  const actualRole = profileResult.profile?.role || "user";
  if (actualRole !== expectedRole) {
    await signOut(auth);
    return {
      ok: false,
      error:
        expectedRole === "admin"
          ? "Access denied. This account is not an admin account."
          : "Access denied. This account is not a user account.",
    };
  }

  return loginResult;
}

export async function signupWithEmail({ name, email, password, role }) {
  const configError = getConfigErrorResponse();
  if (configError || !auth || !db) {
    return (
      configError || { ok: false, error: "Firebase auth/firestore is not configured." }
    );
  }

  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);

    if (name?.trim()) {
      await updateProfile(result.user, { displayName: name.trim() });
    }

    const normalizedEmail = (result.user.email || email || "").trim().toLowerCase();

    const profileSaveResult = await saveUserProfile({
      uid: result.user.uid,
      name: name?.trim() || "",
      email: normalizedEmail,
      role,
      address: "",
      roleNo: "",
    });

    if (!profileSaveResult.ok) {
      return {
        ok: false,
        error: `Account created, but profile setup failed: ${profileSaveResult.error}`,
      };
    }

    await setDoc(
      doc(db, "users", normalizedEmail),
      {
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );

    return { ok: true, user: result.user };
  } catch (error) {
    return { ok: false, error: getFriendlyError(error) };
  }
}

export async function getUserProfile(uid, email = "") {
  const configError = getConfigErrorResponse();
  if (configError || !db) {
    return configError || { ok: false, error: "Firestore is not configured." };
  }

  try {
    const normalizedEmail = (email || "").trim().toLowerCase();

    if (normalizedEmail) {
      const emailRef = doc(db, "users", normalizedEmail);
      const emailSnap = await getDoc(emailRef);

      if (emailSnap.exists()) {
        return { ok: true, profile: emailSnap.data() };
      }
    }

    const legacyRef = doc(db, "users", uid);
    const legacySnap = await getDoc(legacyRef);

    if (!legacySnap.exists()) {
      const currentEmail = (auth?.currentUser?.email || "").trim().toLowerCase();
      return {
        ok: true,
        profile: {
          name: auth?.currentUser?.displayName || "",
          email: currentEmail,
          role: "user",
          userId: currentEmail,
          adminId: "",
          address: "",
          roleNo: "",
        },
      };
    }

    const profile = legacySnap.data();

    const migrationEmail = (profile?.email || normalizedEmail || "").trim().toLowerCase();
    if (migrationEmail) {
      // Best-effort migration from old uid docId to email docId.
      // Do not fail profile load if rules block writes/deletes.
      try {
        await setDoc(
          doc(db, "users", migrationEmail),
          { ...profile, email: migrationEmail },
          { merge: true }
        );
        await deleteDoc(legacyRef);
        return { ok: true, profile: { ...profile, email: migrationEmail } };
      } catch {
        return { ok: true, profile: { ...profile, email: migrationEmail } };
      }
    }

    return { ok: true, profile };
  } catch (error) {
    return { ok: false, error: getFriendlyError(error) };
  }
}

export async function saveUserProfile({ uid, name, email, role, address, roleNo }) {
  const configError = getConfigErrorResponse();
  if (configError || !db) {
    return configError || { ok: false, error: "Firestore is not configured." };
  }

  try {
    const normalizedEmail = (email || "").trim().toLowerCase();
    const normalizedRole = role || "user";
    if (!normalizedEmail) {
      return { ok: false, error: "Email is required to save profile." };
    }

    await setDoc(
      doc(db, "users", normalizedEmail),
      {
        uid,
        name: name?.trim() || "",
        email: normalizedEmail,
        role: normalizedRole,
        userId: normalizedRole === "user" ? normalizedEmail : "",
        adminId: normalizedRole === "admin" ? normalizedEmail : "",
        address: address?.trim() || "",
        roleNo: roleNo?.trim() || "",
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return { ok: true };
  } catch (error) {
    return { ok: false, error: getFriendlyError(error) };
  }
}

export async function getAllUsersProfiles() {
  const configError = getConfigErrorResponse();
  if (configError || !db) {
    return configError || { ok: false, error: "Firestore is not configured." };
  }

  try {
    const snapshot = await getDocs(collection(db, "users"));
    const users = snapshot.docs.map((item) => ({
      uid: item.data()?.uid || "",
      docId: item.id,
      ...item.data(),
    }));
    return { ok: true, users };
  } catch (error) {
    return { ok: false, error: getFriendlyError(error) };
  }
}

export async function saveAnyUserProfile({
  uid,
  name,
  email,
  role,
  address,
  roleNo,
  previousEmail,
}) {
  const result = await saveUserProfile({ uid, name, email, role, address, roleNo });
  if (!result.ok) {
    return result;
  }

  const oldEmail = (previousEmail || "").trim().toLowerCase();
  const newEmail = (email || "").trim().toLowerCase();
  if (oldEmail && newEmail && oldEmail !== newEmail && db) {
    await deleteDoc(doc(db, "users", oldEmail));
  }

  return { ok: true };
}

const getTodayDateKey = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const normalizeTimeValue = (value) => (value || "").trim();

const parseTimeToMinutes = (value) => {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) {
    return null;
  }

  const [hour, minute] = value.split(":").map((part) => Number(part));
  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  return hour * 60 + minute;
};

const toHourMinute = (minutes) => {
  const safeMinutes = Math.max(0, minutes);
  const hour = String(Math.floor(safeMinutes / 60)).padStart(2, "0");
  const minute = String(safeMinutes % 60).padStart(2, "0");
  return `${hour}:${minute}`;
};

const calculateOvertime = (inTime, outTime) => {
  const inMinutes = parseTimeToMinutes(inTime);
  const outMinutes = parseTimeToMinutes(outTime);
  if (inMinutes === null || outMinutes === null || outMinutes <= inMinutes) {
    return "00:00";
  }

  const workedMinutes = outMinutes - inMinutes;
  const standardDayMinutes = 8 * 60;
  return toHourMinute(workedMinutes > standardDayMinutes ? workedMinutes - standardDayMinutes : 0);
};

const sortAttendanceByDateDesc = (items) =>
  [...items].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

export async function getUserAttendance(email) {
  const configError = getConfigErrorResponse();
  if (configError || !db) {
    return configError || { ok: false, error: "Firestore is not configured." };
  }

  try {
    const normalizedEmail = (email || "").trim().toLowerCase();
    if (!normalizedEmail) {
      return { ok: false, error: "Email is required to load attendance." };
    }

    const snapshot = await getDoc(doc(db, "users", normalizedEmail));
    const attendance = Array.isArray(snapshot.data()?.attendance)
      ? snapshot.data().attendance
      : [];

    return { ok: true, attendance: sortAttendanceByDateDesc(attendance) };
  } catch (error) {
    return { ok: false, error: getFriendlyError(error) };
  }
}

export async function saveTodayAttendance({
  uid,
  email,
  intime,
  outtime,
  weekoff,
  leave,
}) {
  const configError = getConfigErrorResponse();
  if (configError || !db) {
    return configError || { ok: false, error: "Firestore is not configured." };
  }

  try {
    const normalizedEmail = (email || "").trim().toLowerCase();
    if (!normalizedEmail) {
      return { ok: false, error: "Email is required to save attendance." };
    }

    const isWeekoff = Boolean(weekoff);
    const isLeave = Boolean(leave);
    if (isWeekoff && isLeave) {
      return { ok: false, error: "Weekoff and leave cannot both be selected." };
    }

    const normalizedInTime = normalizeTimeValue(intime);
    const normalizedOutTime = normalizeTimeValue(outtime);

    if (!isWeekoff && !isLeave && !normalizedInTime) {
      return { ok: false, error: "In time is required for today." };
    }

    if (normalizedOutTime && !normalizedInTime) {
      return { ok: false, error: "Set in time before out time." };
    }

    const inMinutes = parseTimeToMinutes(normalizedInTime);
    const outMinutes = parseTimeToMinutes(normalizedOutTime);
    if (normalizedInTime && inMinutes === null) {
      return { ok: false, error: "Invalid in time format." };
    }

    if (normalizedOutTime && outMinutes === null) {
      return { ok: false, error: "Invalid out time format." };
    }

    if (inMinutes !== null && outMinutes !== null && outMinutes < inMinutes) {
      return { ok: false, error: "Out time must be after in time." };
    }

    const todayDate = getTodayDateKey();
    const userRef = doc(db, "users", normalizedEmail);
    const snapshot = await getDoc(userRef);
    const existingAttendance = Array.isArray(snapshot.data()?.attendance)
      ? snapshot.data().attendance
      : [];

    const nextEntry = {
      date: todayDate,
      intime: isWeekoff || isLeave ? "" : normalizedInTime,
      outtime: isWeekoff || isLeave ? "" : normalizedOutTime,
      overtime:
        isWeekoff || isLeave
          ? "00:00"
          : calculateOvertime(normalizedInTime, normalizedOutTime),
      weekoff: isWeekoff,
      leave: isLeave,
      updatedAt: new Date().toISOString(),
    };

    const existingIndex = existingAttendance.findIndex(
      (item) => (item?.date || "") === todayDate
    );

    const nextAttendance = [...existingAttendance];
    if (existingIndex >= 0) {
      nextAttendance[existingIndex] = {
        ...nextAttendance[existingIndex],
        ...nextEntry,
      };
    } else {
      nextAttendance.push(nextEntry);
    }

    await setDoc(
      userRef,
      {
        uid: uid || snapshot.data()?.uid || "",
        email: normalizedEmail,
        attendance: sortAttendanceByDateDesc(nextAttendance),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return { ok: true, attendance: sortAttendanceByDateDesc(nextAttendance) };
  } catch (error) {
    return { ok: false, error: getFriendlyError(error) };
  }
}

const normalizeDateKey = (dateValue) => {
  const raw = (dateValue || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }
  return "";
};

const ensureAttendanceArray = (attendance) =>
  Array.isArray(attendance) ? attendance : [];

const upsertAttendanceForDate = ({ attendance, date, patch }) => {
  const next = [...ensureAttendanceArray(attendance)];
  const index = next.findIndex((item) => (item?.date || "") === date);
  if (index >= 0) {
    next[index] = { ...next[index], ...patch, date };
  } else {
    next.push({ date, ...patch });
  }
  return sortAttendanceByDateDesc(next);
};

const buildAttendanceEntry = ({ date, intime, outtime, weekoff, leave }) => {
  const normalizedInTime = normalizeTimeValue(intime);
  const normalizedOutTime = normalizeTimeValue(outtime);
  const isWeekoff = Boolean(weekoff);
  const isLeave = Boolean(leave);

  return {
    date,
    intime: isWeekoff || isLeave ? "" : normalizedInTime,
    outtime: isWeekoff || isLeave ? "" : normalizedOutTime,
    overtime:
      isWeekoff || isLeave
        ? "00:00"
        : calculateOvertime(normalizedInTime, normalizedOutTime),
    weekoff: isWeekoff,
    leave: isLeave,
    updatedAt: new Date().toISOString(),
  };
};

const getDateRange = (startDate, endDate) => {
  const start = normalizeDateKey(startDate);
  const end = normalizeDateKey(endDate);
  if (!start || !end || start > end) {
    return [];
  }

  const output = [];
  let cursor = new Date(`${start}T00:00:00`);
  const last = new Date(`${end}T00:00:00`);
  while (cursor <= last) {
    const year = cursor.getFullYear();
    const month = String(cursor.getMonth() + 1).padStart(2, "0");
    const day = String(cursor.getDate()).padStart(2, "0");
    output.push(`${year}-${month}-${day}`);
    cursor.setDate(cursor.getDate() + 1);
  }

  return output;
};

export async function adminUpdateUserAttendanceByDate({
  email,
  date,
  intime,
  outtime,
  weekoff,
  leave,
}) {
  const configError = getConfigErrorResponse();
  if (configError || !db) {
    return configError || { ok: false, error: "Firestore is not configured." };
  }

  try {
    const normalizedEmail = (email || "").trim().toLowerCase();
    const normalizedDate = normalizeDateKey(date);
    if (!normalizedEmail || !normalizedDate) {
      return { ok: false, error: "Email and date are required." };
    }

    if (Boolean(weekoff) && Boolean(leave)) {
      return { ok: false, error: "Weekoff and leave cannot both be selected." };
    }

    const inMinutes = parseTimeToMinutes(normalizeTimeValue(intime));
    const outMinutes = parseTimeToMinutes(normalizeTimeValue(outtime));
    if (normalizeTimeValue(intime) && inMinutes === null) {
      return { ok: false, error: "Invalid in time format." };
    }
    if (normalizeTimeValue(outtime) && outMinutes === null) {
      return { ok: false, error: "Invalid out time format." };
    }
    if (inMinutes !== null && outMinutes !== null && outMinutes < inMinutes) {
      return { ok: false, error: "Out time must be after in time." };
    }

    const userRef = doc(db, "users", normalizedEmail);
    const snap = await getDoc(userRef);
    const existing = ensureAttendanceArray(snap.data()?.attendance);
    const entry = buildAttendanceEntry({
      date: normalizedDate,
      intime,
      outtime,
      weekoff,
      leave,
    });
    const nextAttendance = upsertAttendanceForDate({
      attendance: existing,
      date: normalizedDate,
      patch: entry,
    });

    await setDoc(
      userRef,
      {
        email: normalizedEmail,
        attendance: nextAttendance,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return { ok: true, attendance: nextAttendance };
  } catch (error) {
    return { ok: false, error: getFriendlyError(error) };
  }
}

export async function adminBulkSetLeaveByDate({
  date,
  userEmails,
  leave = true,
}) {
  const configError = getConfigErrorResponse();
  if (configError || !db) {
    return configError || { ok: false, error: "Firestore is not configured." };
  }

  try {
    const normalizedDate = normalizeDateKey(date);
    if (!normalizedDate) {
      return { ok: false, error: "Valid date is required." };
    }

    const emails = Array.isArray(userEmails)
      ? userEmails.map((item) => (item || "").trim().toLowerCase()).filter(Boolean)
      : [];
    if (emails.length === 0) {
      return { ok: false, error: "Select at least one user." };
    }

    for (const email of emails) {
      const userRef = doc(db, "users", email);
      const snap = await getDoc(userRef);
      const existing = ensureAttendanceArray(snap.data()?.attendance);
      const entry = buildAttendanceEntry({
        date: normalizedDate,
        intime: "",
        outtime: "",
        weekoff: false,
        leave: Boolean(leave),
      });
      const nextAttendance = upsertAttendanceForDate({
        attendance: existing,
        date: normalizedDate,
        patch: entry,
      });

      await setDoc(
        userRef,
        { email, attendance: nextAttendance, updatedAt: serverTimestamp() },
        { merge: true }
      );
    }

    return { ok: true };
  } catch (error) {
    return { ok: false, error: getFriendlyError(error) };
  }
}

export async function adminMarkWeekoffForAllUsersByDate({ date }) {
  const configError = getConfigErrorResponse();
  if (configError || !db) {
    return configError || { ok: false, error: "Firestore is not configured." };
  }

  try {
    const normalizedDate = normalizeDateKey(date);
    if (!normalizedDate) {
      return { ok: false, error: "Valid date is required." };
    }

    const snapshot = await getDocs(collection(db, "users"));
    const userProfiles = snapshot.docs
      .map((item) => ({ docId: item.id, ...item.data() }))
      .filter((item) => (item.role || "user") === "user" && item.email);

    for (const user of userProfiles) {
      const email = (user.email || "").trim().toLowerCase();
      const existing = ensureAttendanceArray(user.attendance);
      const entry = buildAttendanceEntry({
        date: normalizedDate,
        intime: "",
        outtime: "",
        weekoff: true,
        leave: false,
      });
      const nextAttendance = upsertAttendanceForDate({
        attendance: existing,
        date: normalizedDate,
        patch: entry,
      });

      await setDoc(
        doc(db, "users", email),
        { email, attendance: nextAttendance, updatedAt: serverTimestamp() },
        { merge: true }
      );
    }

    return { ok: true, affectedUsers: userProfiles.length };
  } catch (error) {
    return { ok: false, error: getFriendlyError(error) };
  }
}

export async function adminBulkSetUserAttendanceRange({
  email,
  startDate,
  endDate,
  action,
}) {
  const configError = getConfigErrorResponse();
  if (configError || !db) {
    return configError || { ok: false, error: "Firestore is not configured." };
  }

  try {
    const normalizedEmail = (email || "").trim().toLowerCase();
    if (!normalizedEmail) {
      return { ok: false, error: "Email is required." };
    }

    const dates = getDateRange(startDate, endDate);
    if (dates.length === 0) {
      return { ok: false, error: "Invalid start/end date." };
    }

    const userRef = doc(db, "users", normalizedEmail);
    const snap = await getDoc(userRef);
    let nextAttendance = ensureAttendanceArray(snap.data()?.attendance);

    for (const date of dates) {
      let entry = null;
      if (action === "leave") {
        entry = buildAttendanceEntry({
          date,
          intime: "",
          outtime: "",
          weekoff: false,
          leave: true,
        });
      } else if (action === "weekoff") {
        entry = buildAttendanceEntry({
          date,
          intime: "",
          outtime: "",
          weekoff: true,
          leave: false,
        });
      } else {
        entry = buildAttendanceEntry({
          date,
          intime: "",
          outtime: "",
          weekoff: false,
          leave: false,
        });
      }

      nextAttendance = upsertAttendanceForDate({
        attendance: nextAttendance,
        date,
        patch: entry,
      });
    }

    await setDoc(
      userRef,
      {
        email: normalizedEmail,
        attendance: sortAttendanceByDateDesc(nextAttendance),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return { ok: true, attendance: sortAttendanceByDateDesc(nextAttendance) };
  } catch (error) {
    return { ok: false, error: getFriendlyError(error) };
  }
}
