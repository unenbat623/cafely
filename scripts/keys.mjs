// Prints fresh values for VAPID_* and CREDENTIAL_KEY as JSON for `wrangler secret bulk`.
import { generateKeyPairSync, randomBytes } from "node:crypto";
const jwk = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ format: "jwk" });
const point = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]);
console.log(JSON.stringify({ VAPID_PUBLIC_KEY: point.toString("base64url"), VAPID_PRIVATE_KEY: jwk.d, CREDENTIAL_KEY: randomBytes(32).toString("hex") }));
