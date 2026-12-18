/**
 * /api/plat — GET (public) : plats du jour
 * POST (admin) : ajouter un plat, ou le modifier si « id » est fourni
 * DELETE ?id=… (admin) : retirer un plat
 */
import { randomUUID } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { isLoggedIn, isSameOrigin, json } from "../lib/auth.mjs";

const MAX_PLATS = 12;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

function field(form, name, max) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export default async (req) => {
  const store = getStore({ name: "plats-du-jour", consistency: "strong" });

  const plats = (await store.get("plats", { type: "json" })) || [];

  if (req.method === "GET") {
    return json({ plats }, 200, {
      "Cache-Control": "public, max-age=0, must-revalidate",
      // Une minute de cache : évite un appel serveur à chaque visite
      "Netlify-CDN-Cache-Control": "public, max-age=60",
    });
  }

  if (!isSameOrigin(req)) return json({ erreur: "Requête refusée." }, 403);
  if (!isLoggedIn(req)) return json({ erreur: "Reconnectez-vous." }, 401);

  if (req.method === "DELETE") {
    const id = new URL(req.url).searchParams.get("id");
    const removed = plats.find((p) => p.id === id);
    const remaining = plats.filter((p) => p !== removed);
    if (removed) {
      await store.setJSON("plats", remaining);
      await store.delete(`photo/${removed.photo}`);
    }
    return json({ plats: remaining });
  }

  const form = await req.formData().catch(() => null);
  if (!form) return json({ erreur: "Formulaire illisible." }, 400);

  const id = field(form, "id", 36);
  const current = plats.find((p) => p.id === id);
  if (id && !current) return json({ erreur: "Ce plat n'existe plus. Rechargez la page." }, 404);
  if (!id && plats.length >= MAX_PLATS) {
    return json({ erreur: `${MAX_PLATS} plats maximum. Retirez-en un d'abord.` }, 400);
  }

  const nom = field(form, "nom", 60);
  if (!nom) return json({ erreur: "Le nom du plat est obligatoire." }, 400);

  let photo = current?.photo;
  const file = form.get("photo");
  const isNewPhoto = file && typeof file !== "string" && file.size > 0;

  if (isNewPhoto) {
    if (file.size > MAX_PHOTO_BYTES) return json({ erreur: "Photo trop lourde." }, 413);
    const data = await file.arrayBuffer();
    const head = new Uint8Array(data, 0, Math.min(3, data.byteLength));
    if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) {
      return json({ erreur: "La photo doit être au format JPEG." }, 400);
    }
    photo = randomUUID();
    await store.set(`photo/${photo}`, data);
  }
  if (!photo) return json({ erreur: "Ajoutez une photo du plat." }, 400);

  const plat = {
    id: current?.id ?? randomUUID(),
    nom,
    description: field(form, "description", 240),
    prix: field(form, "prix", 30),
    photo,
    publieLe: new Date().toISOString(),
  };
  const updated = current ? plats.map((p) => (p === current ? plat : p)) : [...plats, plat];
  await store.setJSON("plats", updated);
  if (isNewPhoto && current) await store.delete(`photo/${current.photo}`);

  return json({ plats: updated });
};

export const config = { path: "/api/plat", method: ["GET", "POST", "DELETE"] };
