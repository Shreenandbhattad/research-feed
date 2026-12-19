"use client";

import { useSyncExternalStore } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { EMPTY_LIBRARY } from "../library/state";
import { libraryStore } from "./library";
import { authConfigured, getSupabase } from "./supabase";

export type Account = {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
  provider: string | null;
};

export type AuthState = {
  status: "disabled" | "loading" | "signed-out" | "signed-in";
  account: Account | null;
};

export const OWNER_KEY = "rf-library-owner";
const LOADING: AuthState = { status: "loading", account: null };
const NOT_SET_UP = "Accounts are not set up on this site yet.";

let state: AuthState = LOADING;
let started = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function toAccount(user: User): Account {
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    email: user.email ?? null,
    name: text(meta.full_name) ?? text(meta.name),
    avatarUrl: text(meta.avatar_url) ?? text(meta.picture),
    provider: text(user.app_metadata?.provider),
  };
}

function apply(session: Session | null) {
  state = session ? { status: "signed-in", account: toAccount(session.user) } : { status: "signed-out", account: null };
  notify();
}

function finishLoading() {
  if (state.status === "loading") apply(null);
}

function start() {
  if (started) return;
  started = true;
  if (!authConfigured) {
    state = { status: "disabled", account: null };
    notify();
    return;
  }
  void getSupabase().then((supabase) => {
    if (!supabase) return apply(null);
    void supabase.auth.getSession().then(({ data }) => apply(data.session)).catch(finishLoading);
    supabase.auth.onAuthStateChange((_event, session) => apply(session));
  }).catch(finishLoading);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
  };
}

export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, () => state, () => LOADING);
}

function friendly(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("rate limit") || lower.includes("security purposes")) return "Too many tries. Wait a minute and try again.";
  if (lower.includes("expired") || lower.includes("invalid")) return "That code is wrong or has expired. Ask for a new one.";
  if (lower.includes("provider is not enabled")) return "Google sign in is not switched on yet.";
  return message;
}

export async function sendEmailCode(email: string): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  return error ? friendly(error.message) : null;
}

export async function verifyEmailCode(email: string, code: string): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
  return error ? friendly(error.message) : null;
}

export async function signInWithGoogle(next: string): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  const redirectTo = `${window.location.origin}/login?next=${encodeURIComponent(next)}`;
  const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  return error ? friendly(error.message) : null;
}

export async function signOut(): Promise<void> {
  const supabase = await getSupabase();
  if (supabase) await supabase.auth.signOut();
  try {
    window.localStorage.removeItem(OWNER_KEY);
  } catch {}
  libraryStore.set(EMPTY_LIBRARY);
}

export type Profile = { displayName: string | null; avatarUrl: string | null; username: string | null };

export async function loadProfile(userId: string): Promise<Profile | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.from("profiles").select("display_name, avatar_url, username").eq("id", userId).maybeSingle();
  if (error || !data) return null;
  return { displayName: text(data.display_name), avatarUrl: text(data.avatar_url), username: text(data.username) };
}

export async function saveDisplayName(userId: string, displayName: string): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  const { error } = await supabase
    .from("profiles")
    .upsert({ id: userId, display_name: displayName, updated_at: new Date().toISOString() });
  return error ? friendly(error.message) : null;
}
