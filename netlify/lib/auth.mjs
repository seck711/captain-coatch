/**
 * Connexion à la page admin : un seul mot de passe (variable ADMIN_PASSWORD
 * dans Netlify), puis un cookie signé. Changer le mot de passe déconnecte tout le monde.
 */
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";

const COOKIE = "cc_admin";
const SESSION_SECONDS = 7 * 24 * 60 * 60;
export const MIN_PASSWORD_LENGTH = 16;

const keys = new Map();

function keyFor(password) {
  return scryptSync(password, "captain-coach-admin-v1", 32);
}

function adminKey() {
  const password = process.env.ADMIN_PASSWORD || "";
  if (password.length < MIN_PASSWORD_LENGTH) return null;
  if (!keys.has(password)) keys.set(password, keyFor(password));
  return keys.get(password);
}

function sign(expires, key) {
  return createHmac("sha256", key).update(`session:${expires}`).digest();
}

export function isConfigured() {
  return adminKey() !== null;
}

export function checkPassword(candidate) {
  const key = adminKey();
  if (!key || typeof candidate !== "string" || candidate.length > 200) return false;
  return timingSafeEqual(keyFor(candidate), key);
}

export function sessionCookie() {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const value = `${expires}.${sign(expires, adminKey()).toString("hex")}`;
  return cookie(value, SESSION_SECONDS);
}

export function clearedCookie() {
  return cookie("", 0);
}

function cookie(value, maxAge) {
  return `${COOKIE}=${value}; Path=/api; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
}

export function isLoggedIn(req) {
  const key = adminKey();
  const match = (req.headers.get("cookie") || "").match(
    /(?:^|;\s*)cc_admin=(\d{1,12})\.([0-9a-f]{64})(?:;|$)/
  );
  if (!key || !match) return false;
  if (Number(match[1]) < Date.now() / 1000) return false;
  return timingSafeEqual(Buffer.from(match[2], "hex"), sign(match[1], key));
}

/** Refuse les requêtes d'écriture envoyées depuis un autre site. */
export function isSameOrigin(req) {
  const origin = req.headers.get("origin");
  return !origin || origin === new URL(req.url).origin;
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}
