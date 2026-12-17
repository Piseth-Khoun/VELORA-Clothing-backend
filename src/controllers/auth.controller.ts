import type { Request, Response } from "express";
import { getSupabase } from "../config/supabase.js";
import {
  login,
  refreshSession,
  register,
  requestPasswordReset,
  resetPassword,
} from "../services/auth.service.js";

export async function registerCustomer(req: Request, res: Response) {
  res.status(201).json({ data: await register(req.body) });
}

export async function loginCustomer(req: Request, res: Response) {
  res.json({ data: await login(req.body) });
}

export async function logoutCustomer(_req: Request, res: Response) {
  const token = _req.header("authorization")?.replace(/^Bearer\s+/i, "");
  if (token) {
    const { error } = await getSupabase().auth.admin.signOut(token, "local");
    if (error) throw error;
  }
  res.json({ data: { message: "Signed out." } });
}

export async function refreshCustomerSession(req: Request, res: Response) {
  res.json({ data: await refreshSession(req.body.refresh_token) });
}

export async function currentCustomer(req: Request, res: Response) {
  const { data, error } = await getSupabase()
    .from("profiles")
    .select("id,email,full_name,phone,role,created_at")
    .eq("id", req.user!.id)
    .single();
  if (error) throw error;
  res.json({ data });
}

export async function updateCustomer(req: Request, res: Response) {
  const { data, error } = await getSupabase()
    .from("profiles")
    .update({ full_name: req.body.full_name, phone: req.body.phone || null })
    .eq("id", req.user!.id)
    .select("id,email,full_name,phone,role")
    .single();
  if (error) throw error;
  res.json({ data });
}

export async function forgotPassword(req: Request, res: Response) {
  await requestPasswordReset(req.body.email);
  res.json({
    data: { message: "If that account exists, a reset link has been sent." },
  });
}

export async function finishPasswordReset(req: Request, res: Response) {
  await resetPassword(req.body.token_hash, req.body.password);
  res.json({ data: { message: "Password updated." } });
}
