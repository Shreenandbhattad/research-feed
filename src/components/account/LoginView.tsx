"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cleanCode, isCode, isEmail, normalizeEmail } from "@/lib/account/validate";
import { sendEmailCode, signInWithGoogle, useAuth, verifyEmailCode } from "@/lib/client/auth";
import { GoogleMark } from "../icons";
import { Panel } from "../settings/Panel";

const RESEND_SECONDS = 30;

export function LoginView({ next }: { next: string }) {
  const router = useRouter();
  const { status } = useAuth();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (status === "signed-in") router.replace(next);
  }, [status, next, router]);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  if (status === "disabled") {
    return (
      <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
        <Panel title="Sign in">
          <p className="text-[14px]">Accounts are not switched on for this site yet.</p>
          <p className="mt-2 text-[13px] text-mute">Your likes and saves still work and stay in this browser.</p>
          <Link href="/" className="mac-btn mt-4">
            Back to the feed
          </Link>
        </Panel>
      </div>
    );
  }

  const send = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!isEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError(null);
    const problem = await sendEmailCode(normalizeEmail(email));
    setBusy(false);
    if (problem) {
      setError(problem);
      return;
    }
    setStep("code");
    setCode("");
    setWait(RESEND_SECONDS);
  };

  const verify = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isCode(code)) {
      setError("Enter the code from the email.");
      return;
    }
    setBusy(true);
    setError(null);
    const problem = await verifyEmailCode(normalizeEmail(email), code);
    setBusy(false);
    if (problem) setError(problem);
  };

  const google = async () => {
    setBusy(true);
    setError(null);
    const problem = await signInWithGoogle(next);
    if (problem) {
      setBusy(false);
      setError(problem);
    }
  };

  return (
    <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
      <Panel title={step === "email" ? "Sign in" : "Check your email"}>
        {step === "email" ? (
          <>
            <p className="text-[14px]">Keep your likes, saves and hidden posts on every device.</p>
            <button type="button" onClick={google} disabled={busy} className="mac-btn mt-4 w-full justify-center">
              <GoogleMark />
              Continue with Google
            </button>
            <div className="my-4 flex items-center gap-3 font-pixel text-[13px] text-mute" aria-hidden="true">
              <span className="h-0 flex-1 border-t-2 border-dotted border-black" />
              or
              <span className="h-0 flex-1 border-t-2 border-dotted border-black" />
            </div>
            <form onSubmit={send} className="flex flex-col gap-3" noValidate>
              <label htmlFor="email" className="font-pixel text-[14px] font-bold">
                Email
              </label>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mac-input"
                required
              />
              <button type="submit" disabled={busy} className="mac-btn mac-btn-default w-fit">
                {busy ? "Sending..." : "Email me a code"}
              </button>
            </form>
          </>
        ) : (
          <form onSubmit={verify} className="flex flex-col gap-3" noValidate>
            <p className="text-[14px]">
              We sent a code to <span className="font-semibold">{normalizeEmail(email)}</span>.
            </p>
            <label htmlFor="code" className="font-pixel text-[14px] font-bold">
              Code
            </label>
            <input
              id="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              value={code}
              onChange={(event) => setCode(cleanCode(event.target.value))}
              className="mac-input font-mono tracking-[0.3em]"
              autoFocus
              required
            />
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={busy} className="mac-btn mac-btn-default">
                {busy ? "Checking..." : "Sign in"}
              </button>
              <button type="button" disabled={busy || wait > 0} onClick={() => send()} className="mac-btn">
                {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setError(null);
              }}
              className="w-fit text-[13px] text-mute underline"
            >
              Use a different email
            </button>
          </form>
        )}
        <p role="alert" aria-live="polite" className="mt-3 min-h-[20px] text-[13px] font-semibold text-mac-red">
          {error}
        </p>
        <p className="mt-1 text-[12px] text-mute">
          We store your email, your name and your library. Nothing is shared.
        </p>
      </Panel>
    </div>
  );
}
