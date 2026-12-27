import { randomBytes } from "node:crypto";
import { z } from "zod";
import { get, hashPassword, run } from "./db";
import { digest } from "./security";

// Call from a rate-limited server endpoint once a verified delivery channel exists.
export async function issueReset(userId: string, deliver: (token: string) => Promise<void>, ttl = 900_000) {
  const token = randomBytes(32).toString("hex");
  await run("INSERT OR REPLACE INTO password_resets(user_id,digest,expires) VALUES(?,?,?)",
    [userId, digest(token), Date.now()+ttl]);
  await deliver(token);
}

export async function consumeReset(token: string, password: string) {
  if (!z.string().regex(/^[0-9a-f]{64}$/).safeParse(token).success ||
      !z.string().min(12).max(200).safeParse(password).success) return false;
  const { salt, hash } = hashPassword(password);
  return Boolean(await get(`UPDATE users SET salt=?,hash=? WHERE id=(
    SELECT user_id FROM password_resets WHERE digest=? AND expires>?
  ) RETURNING id`, [salt,hash,digest(token),Date.now()]));
}
