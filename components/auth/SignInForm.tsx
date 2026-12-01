"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button, Numerals, SegmentedControl } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { AuthMode, AuthOutcome, OAuthProvider } from "@/lib/auth/client";
import { REQUEST_ACCESS_HREF } from "@/lib/auth/config";
import { describeAuthError, type AuthFailure } from "@/lib/auth/errors";
import { validateEmail, validatePassword } from "@/lib/auth/validate";
import { useAuthClient } from "./AuthContext";

type Busy = null | "password" | "code" | "link" | OAuthProvider;
type Step = "form" | "code" | "link_sent" | "link_verified";

const COPY = {
  sign_in: { heading: "Pick up right where you left off.", lede: "Sign in to resume your Lessons.", submit: "Sign in", busy: "Signing in…" },
  create: { heading: "Start Lesson 1.", lede: "Create your account. The beta is invite-only.", submit: "Create account", busy: "Creating account…" },
} as const;

export type SignInNotice = "sso_incomplete" | "link_verified" | "link_expired" | null;

type Props = {
  initialMode: AuthMode;
  redirectTo: string;
  /** Invitation ticket (`__clerk_ticket`) for Create account. */
  ticket?: string | null;
  notice?: SignInNotice;
};

/** Our own sign-in / create-account UI over the `AuthClient` seam (Clerk or stub). */
export function SignInForm({ initialMode, redirectTo, ticket = null, notice = null }: Props) {
  const client = useAuthClient();
  const router = useRouter();
  const id = useId();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });
  const [busy, setBusy] = useState<Busy>(null);
  const [step, setStep] = useState<Step>(notice === "link_verified" ? "link_verified" : "form");
  const [failure, setFailure] = useState<AuthFailure | null>(
    notice === "sso_incomplete"
      ? { kind: "invite_only" }
      : notice === "link_expired"
        ? describeAuthError({ code: "verification_expired" })
        : null,
  );
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const invited = mode === "create" && !!ticket;
  const copy = COPY[mode];
  const emailError = touched.email && !invited ? validateEmail(email) : null;
  const passwordError = touched.password ? validatePassword(password, mode) : null;
  const ids = { email: `${id}-email`, emailErr: `${id}-email-err`, pw: `${id}-pw`, pwErr: `${id}-pw-err`, pwHint: `${id}-pw-hint` };

  function switchMode(next: AuthMode) {
    setMode(next);
    setFailure(null);
    setStep("form");
    setTouched({ email: false, password: false });
    const qs = new URLSearchParams();
    if (next === "create") qs.set("mode", "create");
    if (next === "create" && ticket) qs.set("__clerk_ticket", ticket);
    const s = qs.toString();
    router.replace(s ? `/sign-in?${s}` : "/sign-in", { scroll: false });
  }

  function settle(outcome: AuthOutcome) {
    switch (outcome.status) {
      case "complete":
      case "redirecting":
        return; // navigating away; keep the spinner
      case "needs_email_code":
        setStep("code");
        break;
      case "email_link_sent":
        setStep("link_sent");
        break;
      case "failed":
        setFailure(outcome.failure);
        break;
    }
    setBusy(null);
  }

  async function run(kind: Exclude<Busy, null>, go: () => Promise<AuthOutcome>) {
    setFailure(null);
    setBusy(kind);
    try {
      settle(await go());
    } catch (err) {
      settle({ status: "failed", failure: describeAuthError(err) });
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (step === "code") {
      void run("code", () => client.verifyEmailCode(code.trim(), redirectTo));
      return;
    }
    setTouched({ email: true, password: true });
    const eErr = invited ? null : validateEmail(email);
    const pErr = validatePassword(password, mode);
    if (eErr) return emailRef.current?.focus();
    if (pErr) return passwordRef.current?.focus();
    if (invited) void run("password", () => client.ticket(ticket!, password, redirectTo));
    else void run("password", () => client.password(mode, { email: email.trim(), password }, redirectTo));
  }

  function onMagicLink() {
    if (busy) return;
    setTouched((t) => ({ ...t, email: true }));
    if (validateEmail(email)) return emailRef.current?.focus();
    void run("link", () => client.emailLink(mode, email.trim(), redirectTo, () => setStep("link_sent")));
  }

  function backToForm() {
    setStep("form");
    setCode("");
    setFailure(null);
    setBusy(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <SegmentedControl
        label="Account"
        options={[
          { value: "sign_in", label: "Sign in" },
          { value: "create", label: "Create account" },
        ]}
        value={mode}
        onChange={switchMode}
        className="self-start"
      />

      <div className="flex flex-col gap-2">
        <h1 className="display text-[clamp(1.75rem,1.4rem+1.6vw,2.5rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance text-ink">
          <Numerals>{copy.heading}</Numerals>
        </h1>
        <p className="text-ink-2">{invited ? "You've been invited. Choose a password to finish." : copy.lede}</p>
      </div>

      {failure ? <FailureBanner failure={failure} onDismiss={() => setFailure(null)} /> : null}

      <form aria-label={copy.submit} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {step === "link_verified" ? (
          <p role="status" className="rounded-lg border border-rule bg-wash p-4 text-sm text-ink-2">
            Email verified. Return to the tab where you asked for the link to continue.
          </p>
        ) : step === "link_sent" ? (
          <div role="status" className="flex flex-col gap-3 rounded-lg border border-rule bg-wash p-4 text-sm text-ink-2">
            <p>
              <strong className="text-ink">Check your email.</strong> We sent a sign-in link to{" "}
              <span className="text-ink">{email.trim()}</span>. Keep this tab open.
            </p>
            <TextButton onClick={backToForm}>Use a different email</TextButton>
          </div>
        ) : step === "code" ? (
          <>
            <p className="text-sm text-ink-2">
              We emailed a 6-digit code to <span className="text-ink">{email.trim() || "you"}</span>.
            </p>
            <Field label="Verification code" htmlFor={`${id}-code`}>
              <input
                id={`${id}-code`}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                className={inputClasses(false)}
              />
            </Field>
            <SubmitButton busy={busy === "code"} label="Verify email" busyLabel="Verifying…" />
            <TextButton onClick={backToForm}>Use a different email</TextButton>
          </>
        ) : (
          <>
            {invited ? null : (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(["google", "github"] as const).map((p) => (
                    <Button
                      key={p}
                      variant="ghost"
                      disabled={!!busy && busy !== p}
                      aria-busy={busy === p || undefined}
                      onClick={() => void run(p, () => client.oauth(mode, p, redirectTo))}
                      className="w-full"
                    >
                      {busy === p ? <Spinner /> : <ProviderIcon provider={p} />}
                      Continue with {p === "google" ? "Google" : "GitHub"}
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-3 text-xs text-muted" aria-hidden="true">
                  <span className="h-px flex-1 bg-rule" />
                  or continue with email
                  <span className="h-px flex-1 bg-rule" />
                </div>
                <Field label="Email" htmlFor={ids.email} error={emailError} errorId={ids.emailErr}>
                  <input
                    ref={emailRef}
                    id={ids.email}
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={(e) => {
                      // Leaving for one of our buttons: that action validates itself. Showing the
                      // error now would shift the layout under the pointer and swallow the click.
                      if (e.relatedTarget instanceof HTMLButtonElement && e.relatedTarget.form === e.currentTarget.form) return;
                      if (email) setTouched((t) => ({ ...t, email: true }));
                    }}
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby={emailError ? ids.emailErr : undefined}
                    className={inputClasses(!!emailError)}
                  />
                </Field>
              </>
            )}
            <Field label="Password" htmlFor={ids.pw}>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id={ids.pw}
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "create" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => password && mode === "create" && setTouched((t) => ({ ...t, password: true }))}
                  aria-invalid={passwordError ? true : undefined}
                  aria-describedby={passwordError ? ids.pwErr : mode === "create" ? ids.pwHint : undefined}
                  className={cn(inputClasses(!!passwordError), "pr-16")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-controls={ids.pw}
                  className="absolute inset-y-0 right-0 min-w-11 rounded-r-lg px-3 text-xs font-medium text-ink-2 transition-colors duration-150 hover:text-ink"
                >
                  {showPassword ? "Hide" : "Show"}
                  <span className="sr-only"> password</span>
                </button>
              </div>
              {/* Error replaces the hint in place, so blur-validation never shifts the submit button. */}
              {passwordError ? (
                <p id={ids.pwErr} className="text-sm text-red">
                  <span aria-hidden="true">! </span>
                  {passwordError}
                </p>
              ) : mode === "create" ? (
                <p id={ids.pwHint} className="text-sm text-muted">
                  At least <span className="num">8</span> characters.
                </p>
              ) : null}
            </Field>
            <SubmitButton busy={busy === "password"} label={copy.submit} busyLabel={copy.busy} disabled={!!busy} />
            {invited ? null : (
              <TextButton onClick={onMagicLink} disabled={!!busy} busy={busy === "link"}>
                Email me a magic link instead
              </TextButton>
            )}
          </>
        )}
      </form>
    </div>
  );
}

const inputClasses = (invalid: boolean) =>
  cn(
    "h-11 w-full rounded-lg border bg-paper px-3 text-[0.9375rem] text-ink placeholder:text-faint",
    "transition-[border-color,box-shadow] duration-150 outline-none focus-visible:border-blue focus-visible:ring-2 focus-visible:ring-[color-mix(in_oklab,var(--blue)_35%,transparent)]",
    invalid ? "border-red" : "border-line",
  );

function Field({
  label,
  htmlFor,
  error,
  errorId,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string | null;
  errorId?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm text-ink-2">
        {label}
      </label>
      {children}
      {error ? (
        <p id={errorId} className="text-sm text-red">
          <span aria-hidden="true">! </span>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function SubmitButton({ busy, label, busyLabel, disabled }: { busy: boolean; label: string; busyLabel: string; disabled?: boolean }) {
  return (
    <Button type="submit" aria-busy={busy || undefined} disabled={disabled && !busy} className="w-full">
      {busy ? <Spinner /> : null}
      {busy ? busyLabel : label}
    </Button>
  );
}

function TextButton({ children, onClick, disabled, busy }: { children: ReactNode; onClick: () => void; disabled?: boolean; busy?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled && !busy}
      aria-busy={busy || undefined}
      className="inline-flex min-h-11 items-center justify-center gap-2 self-center rounded-full px-3 text-sm text-blue underline-offset-4 hover:underline disabled:opacity-45"
    >
      {busy ? <Spinner /> : null}
      {children}
    </button>
  );
}

function Spinner() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 animate-spin" aria-hidden="true">
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ProviderIcon({ provider }: { provider: OAuthProvider }) {
  return provider === "google" ? (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M15.5 8.2c0-.6 0-1.1-.1-1.6H8v3h4.2a3.6 3.6 0 0 1-1.6 2.4v2h2.6c1.5-1.4 2.3-3.4 2.3-5.8ZM8 16c2.2 0 4-.7 5.3-2l-2.6-2c-.7.5-1.6.8-2.7.8-2.1 0-3.9-1.4-4.5-3.3H.8v2.1A8 8 0 0 0 8 16ZM3.5 9.5a4.8 4.8 0 0 1 0-3V4.4H.8a8 8 0 0 0 0 7.2l2.7-2.1ZM8 3.2c1.2 0 2.3.4 3.1 1.2l2.3-2.3A8 8 0 0 0 .8 4.4l2.7 2.1C4.1 4.6 5.9 3.2 8 3.2Z"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 0a8 8 0 0 0-2.5 15.6c.4 0 .5-.2.5-.4v-1.5c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.3 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.4 7.4 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.8-3.6 4 .3.3.6.8.6 1.5v2.2c0 .2.1.5.6.4A8 8 0 0 0 8 0Z"
      />
    </svg>
  );
}

function FailureBanner({ failure, onDismiss }: { failure: AuthFailure; onDismiss: () => void }) {
  const invite = failure.kind === "invite_only";
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-lg border p-4 text-sm",
        invite
          ? "border-[color-mix(in_oklab,var(--amber)_45%,transparent)] bg-[color-mix(in_oklab,var(--amber)_10%,transparent)]"
          : "border-[color-mix(in_oklab,var(--red)_45%,transparent)] bg-[color-mix(in_oklab,var(--red)_10%,transparent)]",
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {invite ? (
          <>
            <p className="font-medium text-ink">This beta is invite-only — request access</p>
            <p className="text-ink-2">
              That email isn&apos;t on the invite list yet.{" "}
              {REQUEST_ACCESS_HREF ? (
                <a href={REQUEST_ACCESS_HREF} className="text-blue underline underline-offset-4">
                  Request access
                </a>
              ) : (
                <>To get in, ask the person who invited you to the beta for an invitation.</>
              )}{" "}
              Meanwhile, the guest preview is open.
            </p>
          </>
        ) : (
          <p className="text-ink">{failure.message}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="-m-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-2 transition-colors duration-150 hover:text-ink"
      >
        <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
