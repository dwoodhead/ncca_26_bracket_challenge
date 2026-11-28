"use client";
import { useActionState, useState } from "react";
import { signIn, signUp, sendReset, updatePassword } from "@/app/actions";

const init = { ok: false, message: "" };

export function LoginForms() {
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [inState, inAction, inPending] = useActionState(signIn, init);
  const [upState, upAction, upPending] = useActionState(signUp, init);
  const [rsState, rsAction, rsPending] = useActionState(sendReset, init);
  return (
    <div className="card auth">
      <div className="tabs">
        <button className={mode === "in" ? "active" : ""} onClick={() => setMode("in")} type="button">Sign in</button>
        <button className={mode === "up" ? "active" : ""} onClick={() => setMode("up")} type="button">Create account</button>
      </div>
      {mode === "in" && (
        <form action={inAction}>
          <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
          <label className="field"><span>Password</span><input name="password" type="password" required autoComplete="current-password" /></label>
          <button disabled={inPending}>{inPending ? "Signing in…" : "Sign in"}</button>
          {inState.message && <p className="error">{inState.message}</p>}
          <button type="button" className="link small" onClick={() => setMode("reset")}>Forgot password?</button>
        </form>
      )}
      {mode === "up" && (
        <form action={upAction}>
          <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
          <label className="field"><span>Password (8+ characters)</span><input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
          <button disabled={upPending}>{upPending ? "Creating…" : "Create account"}</button>
          {upState.message && <p className={upState.ok ? "ok" : "error"}>{upState.message}</p>}
          <p className="muted small">One bracket per email address.</p>
        </form>
      )}
      {mode === "reset" && (
        <form action={rsAction}>
          <label className="field"><span>Email</span><input name="email" type="email" required /></label>
          <button disabled={rsPending}>Send reset link</button>
          {rsState.message && <p className="ok">{rsState.message}</p>}
          <button type="button" className="link small" onClick={() => setMode("in")}>Back to sign in</button>
        </form>
      )}
    </div>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, init);
  return (
    <form action={action} className="card auth">
      <label className="field"><span>New password</span><input name="password" type="password" minLength={8} required autoComplete="new-password" /></label>
      <button disabled={pending}>Update password</button>
      {state.message && <p className={state.ok ? "ok" : "error"}>{state.message}</p>}
    </form>
  );
}
