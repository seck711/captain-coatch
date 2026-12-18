/** /api/session — GET : connecté ? · POST : connexion · DELETE : déconnexion */
import {
  checkPassword,
  clearedCookie,
  isConfigured,
  isLoggedIn,
  isSameOrigin,
  json,
  sessionCookie,
} from "../lib/auth.mjs";

export default async (req) => {
  if (req.method === "GET") return json({ connecte: isLoggedIn(req) });
  if (!isSameOrigin(req)) return json({ erreur: "Requête refusée." }, 403);

  if (req.method === "DELETE") {
    return json({ connecte: false }, 200, { "Set-Cookie": clearedCookie() });
  }

  if (!isConfigured()) {
    return json({ erreur: "Le mot de passe admin est absent ou trop court dans Netlify (16 caractères minimum)." }, 503);
  }
  const body = await req.json().catch(() => null);
  if (!checkPassword(body?.motDePasse)) {
    return json({ erreur: "Mot de passe incorrect." }, 401);
  }
  return json({ connecte: true }, 200, { "Set-Cookie": sessionCookie() });
};

export const config = {
  path: "/api/session",
  method: ["GET", "POST", "DELETE"],
  // Freine les essais de mots de passe en série
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
