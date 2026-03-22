"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { loginWithRole } from "../Auth/Auth";

export default function UserLogin({ onLoginSuccess }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ type: "", message: "" });
    setIsLoading(true);

    const result = await loginWithRole(email, password, "user");

    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsLoading(false);
      return;
    }

    setStatus({ type: "success", message: "Login successful." });
    setIsLoading(false);

    const params = new URLSearchParams(searchParams.toString());
    params.set("role", "user");
    params.set("mode", "dashboard");
    router.push(`${pathname}?${params.toString()}`);

    if (onLoginSuccess) {
      onLoginSuccess(result.user);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <h2 className="text-lg font-medium">User Login</h2>
      <input
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Email"
        className="w-full rounded border px-3 py-2"
        required
      />
      <input
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="Password"
        className="w-full rounded border px-3 py-2"
        required
      />
      <button
        type="submit"
        disabled={isLoading}
        className="rounded border px-3 py-2 disabled:opacity-60"
      >
        {isLoading ? "Please wait..." : "Login"}
      </button>
      {status.message && (
        <p className={status.type === "error" ? "text-red-600" : "text-green-600"}>
          {status.message}
        </p>
      )}
    </form>
  );
}

