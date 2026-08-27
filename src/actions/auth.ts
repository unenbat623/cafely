"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  authenticate, createUser, emailTaken, endSession, normalizeEmail,
  requireUser, startSession, updatePassword, updateProfile,
} from "@/lib/auth";
import { createShop } from "@/lib/shops";

export type ActionState = { ok?: boolean; error?: string; message?: string; field?: string };

const registerSchema = z.object({
  name: z.string().min(2, "Нэрээ бүрэн бичнэ үү").max(80),
  email: z.email("И-мэйл хаяг буруу байна").max(120),
  phone: z.string().max(30).default(""),
  password: z.string().min(8, "Нууц үг дор хаяж 8 тэмдэгт байх ёстой").max(200),
  shopName: z.string().min(2, "Дэлгүүрийн нэрээ бичнэ үү").max(80),
});

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? "",
    password: formData.get("password"),
    shopName: formData.get("shopName"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.message, field: String(issue.path[0]) };
  }
  if (formData.get("confirm") !== parsed.data.password) {
    return { error: "Нууц үг таарахгүй байна", field: "confirm" };
  }
  if (await emailTaken(parsed.data.email)) {
    return { error: "Энэ и-мэйл аль хэдийн бүртгэлтэй байна", field: "email" };
  }

  const user = await createUser(parsed.data);
  const shop = await createShop({
    ownerId: user.id,
    name: parsed.data.shopName,
    presetId: String(formData.get("preset") || "espresso"),
    phone: parsed.data.phone,
  });
  await startSession(user.id);
  revalidatePath("/", "layout");
  redirect(`/dashboard/${shop.slug}?welcome=1`);
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "И-мэйл, нууц үгээ оруулна уу" };

  const user = await authenticate(email, password);
  if (!user) return { error: "И-мэйл эсвэл нууц үг буруу байна" };

  await startSession(user.id);
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function logoutAction() {
  await endSession();
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (next !== String(formData.get("confirm") ?? "")) return { error: "Шинэ нууц үг таарахгүй байна" };
  const err = await updatePassword(user.id, current, next);
  if (err) return { error: err };
  return { ok: true, message: "Нууц үг солигдлоо. Дахин нэвтэрнэ үү." };
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Нэрээ бүрэн бичнэ үү" };
  await updateProfile(user.id, name, String(formData.get("phone") ?? ""));
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Хадгаллаа" };
}
