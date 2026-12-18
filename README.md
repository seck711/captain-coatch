# Captain Coach — site vitrine

Site vitrine statique pour **Tanor** (« Captain Coach »), préparateur physique multi-sports.

## Voir le site en local

Dans un terminal, à la racine du projet :

```powershell
npm start
```

Puis ouvrez **http://localhost:3000** dans le navigateur.

Sur téléphone (même Wi‑Fi) : `http://VOTRE_IP_LOCALE:3000` (ex. `http://172.16.12.43:3000`).

---

## Performance des photos

Avant chaque déploiement Netlify, les images sont **compressées automatiquement** (`npm run build`).

Sur le site en ligne, Netlify sert en plus des versions **WebP redimensionnées** (CDN images).

⚠️ `npm run optimize-images` **remplace les photos d'origine** par leur version compressée. Ne le lancez pas sur vos originaux en local : il est fait pour tourner sur Netlify, au déploiement.

---

## Déployer en ligne (accessible à tous)

Le site est **100 % statique** (HTML, CSS, JS, images) et sera servi sur **https://captaincoach.sn**.
Les adresses du site (`index.html` : `canonical`, `og:url`, `og:image`, `twitter:image` ; `robots.txt` ; `sitemap.xml`) pointent déjà vers ce domaine.

> Passez par **GitHub + Netlify** : c'est ce qui lance `npm run build` et compresse les photos (~30 Mo → ~12 Mo).
> Le glisser-déposer sur app.netlify.com/drop **ne lance pas** le build : les photos partiraient en taille originale.

### 1. Envoyer le code sur GitHub

Le dépôt Git local est déjà créé (branche `main`). Créez un dépôt vide sur [github.com/new](https://github.com/new) (ex. `captain-coach`), puis :

```powershell
git remote add origin https://github.com/VOTRE_COMPTE/captain-coach.git
git push -u origin main
```

### 2. Brancher le dépôt sur Netlify

1. Sur [app.netlify.com](https://app.netlify.com/) : **Add new site → Import an existing project → GitHub** → choisissez le dépôt.
2. Ne changez rien aux réglages : tout est dans `netlify.toml` (build `npm install && npm run build`, dossier publié `.`).
3. Après le premier déploiement, le site est en ligne sur une adresse `https://xxxx.netlify.app`. Chaque `git push` le remet à jour.

### 3. Relier le domaine captaincoach.sn (acheté chez OVH)

1. Netlify : **Domain management → Add a domain** → `captaincoach.sn`. Acceptez d'ajouter aussi `www.captaincoach.sn`.
2. Netlify affiche les enregistrements DNS à créer. Dans l'espace client OVH : **Web Cloud → Noms de domaine → captaincoach.sn → Zone DNS** :
   - enregistrement **A** pour `captaincoach.sn` (sous-domaine vide) → l'adresse IP indiquée par Netlify ;
   - enregistrement **CNAME** pour `www` → `xxxx.netlify.app.` (l'adresse Netlify du site).
   - supprimez les enregistrements **A** / **AAAA** / **CNAME** qu'OVH a mis par défaut sur ces deux noms (page de parking OVH), sinon ils entrent en conflit.
3. Attendez la propagation (quelques minutes à quelques heures). Netlify crée ensuite le certificat **HTTPS** tout seul (**Domain management → HTTPS**).
4. Vérifiez que `captaincoach.sn` est le **domaine principal** (*Primary domain*) : `www` et `xxxx.netlify.app` y redirigent alors automatiquement.

**Vérifier :** ouvrez https://captaincoach.sn, puis collez le lien dans WhatsApp pour voir l'aperçu (photo + titre).

---

## Structure du projet

```
captain coatch/
├── index.html          # Page principale
├── styles.css          # Styles et couleurs
├── script.js           # Menu mobile, diaporama hero
├── favicon.svg         # Icône du site
├── images/             # Photos et logos
├── netlify.toml        # Config déploiement Netlify
├── robots.txt          # Référencement
├── sitemap.xml         # Plan du site
└── package.json        # Serveur local (npm start)
```

---

## Modifier les contacts

Dans `index.html`, section **Contact** (`id="contact"`) : WhatsApp, Instagram, TikTok et Facebook. Mettez à jour les `href` si les liens changent.

## Ajouter des photos

1. Copiez vos images dans le dossier **`images/`**.
2. Dans `index.html`, section **Galerie**, dupliquez un bloc existant :

```html
<figure class="gallery-item">
  <img src="images/votre-photo.jpg" alt="Description courte" loading="lazy" width="1200" height="900" />
  <figcaption>Votre légende</figcaption>
</figure>
```

Classes optionnelles : `gallery-item-tall` (portrait), `gallery-item-wide` (bandeau).

## Personnaliser le texte

Les blocs **À propos**, **Réalisations** et les légendes de la galerie sont modifiables dans `index.html`. Couleurs et mise en page : variables en tête de `styles.css` (`--accent`, `--bg`, etc.).

## Plats du jour (page admin)

Tanor gère les plats du jour (12 maximum) depuis **https://captaincoach.sn/admin** : photo, nom, description, prix. Ils s'affichent dans la section « Nutrition » en une minute environ, sans redéploiement. Sans plat publié, le bouton « Voir les plats du jour » devient « Demander les plats du jour » (WhatsApp). Les trois plats d'exemple sont fixes : `index.html` et `images/plats/`.

- **Mot de passe** : variable d'environnement `ADMIN_PASSWORD` dans Netlify (Project configuration → Environment variables), 16 caractères minimum, à cocher comme valeur secrète. Redéployer après l'avoir créée ou changée. Le changer déconnecte tous les appareils.
- **Code** : `admin/` (page), `netlify/functions/` (serveur), `netlify/lib/auth.mjs` (connexion). Les plats et leurs photos sont stockés dans Netlify Blobs.
- **Test en local** : `npm install`, puis `npm run dev` et http://localhost:3001/admin/. Le mot de passe de test est dans `scripts/dev-server.mjs`. `npm start` n'inclut pas la partie serveur.
