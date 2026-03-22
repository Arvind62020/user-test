"use client";

import { useState } from "react";
import { signupWithEmail } from "../Auth/Auth";

export default function AdmineSignup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ type: "", message: "" });
    setIsLoading(true);

    const result = await signupWithEmail({ name, email, password, role: "admin" });

    if (!result.ok) {
      setStatus({ type: "error", message: result.error });
      setIsLoading(false);
      return;
    }

    setStatus({ type: "success", message: "Account created." });
    setIsLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <h2 className="text-lg font-medium">Admin Sign Up</h2>
      <input
        type="text"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Name"
        className="w-full rounded border px-3 py-2"
        required
      />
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
        {isLoading ? "Please wait..." : "Sign Up"}
      </button>
      {status.message && (
        <p className={status.type === "error" ? "text-red-600" : "text-green-600"}>
          {status.message}
        </p>
      )}
    </form>
  );
}
