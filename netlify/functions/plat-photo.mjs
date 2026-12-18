/** /api/plat-photo/:id — photo d'un plat (chaque nouvelle photo a un nouvel identifiant) */
import { getStore } from "@netlify/blobs";

export default async (req, context) => {
  const { id } = context.params;
  const data = /^[0-9a-f-]{36}$/.test(id)
    ? await getStore({ name: "plats-du-jour", consistency: "strong" }).get(`photo/${id}`, {
        type: "arrayBuffer",
      })
    : null;
  if (!data) return new Response("Photo introuvable", { status: 404 });

  return new Response(data, {
    headers: {
      "Content-Type": "image/jpeg",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};

export const config = { path: "/api/plat-photo/:id", method: "GET" };
