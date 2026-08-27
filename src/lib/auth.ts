import crypto from "node:crypto";
import { cookies } from "next/headers";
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
  const row = await get<UserRow>("SELECT * FROM users WHERE email = ?", [normalizeEmail(email)]);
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
    token, userId, expires, Date.now(),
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
  if (token) await run("DELETE FROM sessions WHERE token = ?", [token]);
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const rows = await all<UserRow>(
    "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?",
    [token, Date.now()],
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
  if (!shop) throw new Error("Дэлгүүр олдсонгүй");
  if (shop.ownerId !== user.id && user.role !== "admin") throw new Error("Танд энэ дэлгүүрийн эрх байхгүй");
  return { user, shop };
}
