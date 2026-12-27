import { digest } from "./security";
import { redirect } from "next/navigation";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { cloudflare } from "./cloudflare";
import { all, get, hashPassword, newId, run, verifyPassword } from "./db";
import { getShopBySlug, type Shop } from "./shops";

const COOKIE = "cafely_session";
const TTL_MS = 1000 * 60 * 60 * 24 * 30;

export type User = { id: string; email: string; name: string; phone: string; role: string; createdAt: number };

type UserRow = {
  id: unknown; email: unknown; name: unknown; phone: unknown;
  salt: unknown; hash: unknown; role: unknown; created_at: unknown;
};

const toUser = (r: UserRow): User => ({
  id: String(r.id),
  email: String(r.email),
  name: String(r.name ?? ""),
  phone: String(r.phone ?? ""),
  role: String(r.role ?? "owner"),
  createdAt: Number(r.created_at ?? 0),
});

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/* ------------------------------------------------------------ Бүртгэл */

export async function emailTaken(email: string): Promise<boolean> {
  return Boolean(await get("SELECT 1 AS x FROM users WHERE email = ?", [normalizeEmail(email)]));
}

export async function createUser(input: {
  email: string;
  password: string;
  name: string;
  phone?: string;
}): Promise<User> {
  const { salt, hash } = hashPassword(input.password);
  const id = newId("u-");
  await run("INSERT INTO users (id, email, name, phone, salt, hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, 'owner', ?)", [
    id, normalizeEmail(input.email), input.name.trim(), input.phone ?? "", salt, hash, Date.now(),
  ]);
  return (await getUserById(id))!;
}

export async function getUserById(id: string): Promise<User | null> {
  const row = await get<UserRow>("SELECT * FROM users WHERE id = ?", [id]);
  return row ? toUser(row) : null;
}

export async function authenticate(email: string, password: string): Promise<User | null> {
  const row = await get<UserRow>("SELECT * FROM users WHERE email = ? AND id NOT IN (SELECT user_id FROM suspended)", [normalizeEmail(email)]);
  if (!row || !verifyPassword(password, String(row.salt), String(row.hash))) return null;
  return toUser(row);
}

export async function updatePassword(userId: string, current: string, next: string): Promise<string | null> {
  const row = await get<UserRow>("SELECT * FROM users WHERE id = ?", [userId]);
  if (!row || !verifyPassword(current, String(row.salt), String(row.hash))) return "Одоогийн нууц үг буруу байна";
  if (next.length < 8) return "Шинэ нууц үг дор хаяж 8 тэмдэгт байх ёстой";
  const { salt, hash } = hashPassword(next);
  await run("UPDATE users SET salt = ?, hash = ? WHERE id = ?", [salt, hash, userId]);
  await run("DELETE FROM sessions WHERE user_id = ?", [userId]);
  return null;
}

export async function updateProfile(userId: string, name: string, phone: string) {
  await run("UPDATE users SET name = ?, phone = ? WHERE id = ?", [name.trim(), phone.trim(), userId]);
}

/* ------------------------------------------------------------ Session */

export async function startSession(userId: string) {
  await run("DELETE FROM sessions WHERE expires_at < ?", [Date.now()]);
  const token = crypto.randomBytes(32).toString("hex");
  const expires = Date.now() + TTL_MS;
  await run("INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)", [
    digest(token), userId, expires, Date.now(),
  ]);

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await run("DELETE FROM sessions WHERE token = ?", [digest(token)]);
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const rows = await all<UserRow>(
    "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ? AND u.id NOT IN (SELECT user_id FROM suspended)",
    [digest(token), Date.now()],
  );
  return rows[0] ? toUser(rows[0]) : null;
}

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) throw new Error("Нэвтрэх шаардлагатай");
  return user;
}

/** Дэлгүүрийн эзэн мөн эсэхийг шалгаад дэлгүүрийг буцаана */
export async function requireShop(slug: string): Promise<{ user: User; shop: Shop }> {
  const user = await requireUser();
  const shop = await getShopBySlug(slug);
  if (!shop || shop.status !== "active") throw new Error("Дэлгүүр олдсонгүй");
  if (shop.ownerId !== user.id && user.role !== "admin") throw new Error("Танд энэ дэлгүүрийн эрх байхгүй");
  return { user, shop };
}

export async function dashboardShop(slug: string) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const shop = await getShopBySlug(slug);
  if (!shop || shop.status !== "active" || (shop.ownerId !== user.id && user.role !== "admin")) redirect("/dashboard");
  return shop;
}

export async function allowAttempt(scope: string, subject: string) {
  const now = Date.now();
  await run("DELETE FROM attempts WHERE until_ms <= ?", [now]);
  async function consume(key: string, limit: number) {
    const row = await get<{ hits: number }>(
      `INSERT INTO attempts VALUES (?, ?, 1)
       ON CONFLICT(key) DO UPDATE SET hits = hits + 1 RETURNING hits`,
      [digest(scope + ":" + key), now + 900_000],
    );
    return Number(row?.hits) <= limit;
  }
  const { headers } = await import("next/headers");
  const ipHeader = cloudflare() ? "cf-connecting-ip" : process.env.VERCEL ? "x-vercel-forwarded-for" : null;
  const ip = ipHeader ? (await headers()).get(ipHeader) : null;
  return await consume(ip ? "ip:" + ip : "shared", ip ? 40 : 500)
    && await consume("subject:" + normalizeEmail(subject), scope === "register" ? 4 : 10);
}
