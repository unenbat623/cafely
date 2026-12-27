"use server";
import { after } from "next/server";
import { z } from "zod";
import { allowAttempt, normalizeEmail } from "@/lib/auth";
import { get } from "@/lib/db";
import { mailReady, sendMail } from "@/lib/mail";
import { consumeReset, issueReset } from "@/lib/recovery";
import type { ActionState } from "./auth";

export async function requestReset(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = normalizeEmail(String(form.get("email") ?? ""));
  if (!z.email().max(120).safeParse(email).success) return { error: "И-мэйл хаягаа шалгана уу" };
  if (!mailReady()) return { error: "И-мэйлээр сэргээх үйлчилгээ одоогоор идэвхгүй байна" };
  if (!await allowAttempt("reset", email)) return { error: "Түр хүлээгээд дахин оролдоно уу" };
  // Runs after the reply so neither its text nor its timing shows whether the account exists.
  after(async () => {
    const user = await get<{ id: string }>("SELECT id FROM users WHERE email=? AND id NOT IN (SELECT user_id FROM suspended)", [email]);
    if (!user) return;
    try {
      await issueReset(user.id, token => sendMail(email, "Cafely нууц үг сэргээх",
        `Сайн байна уу,\n\nНууц үгээ солихын тулд 15 минутын дотор энэ холбоосоор орно уу:\n${process.env.SITE_URL}/reset#${token}\n\nТа хүсэлт илгээгээгүй бол энэ захидлыг үл тоомсорлоно уу.\n\nCafely`));
    } catch { console.error(JSON.stringify({ level: "error", event: "reset_mail_failed" })); }
  });
  return { ok: true, message: "Энэ хаяг бүртгэлтэй бол сэргээх холбоос илгээлээ. И-мэйл, спам хавтсаа шалгана уу." };
}

export async function finishReset(_prev: ActionState, form: FormData): Promise<ActionState> {
  const password = String(form.get("password") ?? "");
  if (password.length < 12 || password.length > 200) return { error: "Нууц үг дор хаяж 12 тэмдэгт байх ёстой" };
  if (password !== String(form.get("confirm") ?? "")) return { error: "Нууц үг таарахгүй байна" };
  const token = String(form.get("token") ?? "");
  if (!await allowAttempt("reset-finish", token.slice(0, 64))) return { error: "Түр хүлээгээд дахин оролдоно уу" };
  if (!await consumeReset(token, password)) return { error: "Холбоосын хугацаа дууссан эсвэл ашиглагдсан байна. Шинээр хүсэлт илгээнэ үү." };
  return { ok: true, message: "Нууц үг солигдлоо. Шинэ нууц үгээрээ нэвтэрнэ үү." };
}
