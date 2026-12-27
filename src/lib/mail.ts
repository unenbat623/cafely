import { cloudflare } from "./cloudflare";

/** Sending needs the EMAIL binding and MAIL_FROM on a domain onboarded to Cloudflare Email Service. */
export const mailReady = () => Boolean(cloudflare()?.EMAIL && process.env.MAIL_FROM && process.env.SITE_URL);

export async function sendMail(to: string, subject: string, text: string) {
  await cloudflare()!.EMAIL!.send({ from: { email: process.env.MAIL_FROM!, name: "Cafely" }, to, subject, text });
}
