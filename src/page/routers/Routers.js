"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getUserProfile, watchAuthState } from "../Auth/Auth";
import AdmineLogin from "../admine/AdmineLogin";
import AdmineSignup from "../admine/AdmineSignup";
import AdminDashbord from "../admine/AdminComponent/AdminDashbord/AdminDashbord";
import UserDashbord from "../user/component/UserPages/dashbord/UserDashbord";
import UserLogin from "../user/UserLogin";
import UserSignUp from "../user/UserSignUp";

export default function Routers() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sessionRole, setSessionRole] = useState("");
  const [isAuthResolved, setIsAuthResolved] = useState(false);

  const activeRole = searchParams.get("role") === "admin" ? "admin" : "user";
  const rawMode = searchParams.get("mode") || "login";
  const activeMode = ["login", "signup", "dashboard"].includes(rawMode)
    ? rawMode
    : "login";
  const isDashboardMode = activeMode === "dashboard";

  const updateRoute = useCallback((role, mode) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("role", role);
    params.set("mode", mode);
    router.replace(`${pathname}?${params.toString()}`);
  }, [pathname, router, searchParams]);

  const onUserLoginSuccess = () => {
    updateRoute("user", "dashboard");
  };

  useEffect(() => {
    const unsubscribe = watchAuthState(async (user) => {
      if (!user) {
        setSessionRole("");
        setIsAuthResolved(true);
        return;
      }

      const profileResult = await getUserProfile(user.uid, user.email);
      if (!profileResult.ok) {
        setSessionRole("");
        setIsAuthResolved(true);
        return;
      }

      setSessionRole(profileResult.profile?.role || "user");
      setIsAuthResolved(true);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (activeMode !== "dashboard") {
      return;
    }

    if (!isAuthResolved) {
      return;
    }

    if (sessionRole && sessionRole !== activeRole) {
      updateRoute(sessionRole, "dashboard");
    }
  }, [activeMode, activeRole, isAuthResolved, sessionRole, updateRoute]);

  let ActiveComponent = null;

  if (activeRole === "admin") {
    if (activeMode === "signup") {
      ActiveComponent = AdmineSignup;
    } else if (activeMode === "dashboard") {
      ActiveComponent = AdminDashbord;
    } else {
      ActiveComponent = AdmineLogin;
    }
  } else {
    if (activeMode === "signup") {
      ActiveComponent = UserSignUp;
    } else if (activeMode === "dashboard") {
      ActiveComponent = UserDashbord;
    } else {
      ActiveComponent = UserLogin;
    }
  }

  return (
    <main className={`mx-auto p-4 ${isDashboardMode ? "max-w-6xl" : "max-w-md"}`}>
      <h1 className="mb-4 text-xl font-semibold">Auth</h1>

      <div className="mb-4 flex gap-2">
        <select
          value={activeRole}
          onChange={(event) => updateRoute(event.target.value, "login")}
          className="rounded border px-2 py-1"
        >
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>

        <select
          value={activeMode}
          onChange={(event) => updateRoute(activeRole, event.target.value)}
          className="rounded border px-2 py-1"
        >
          <option value="login">Login</option>
          <option value="signup">Sign Up</option>
          <option value="dashboard">Dashboard</option>
        </select>
      </div>

      {activeMode === "dashboard" && !isAuthResolved ? (
        <p>Checking session...</p>
      ) : activeRole === "user" && activeMode === "login" ? (
        <UserLogin onLoginSuccess={onUserLoginSuccess} />
      ) : (
        <ActiveComponent />
      )}
    </main>
  );
}
