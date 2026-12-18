(function () {
  var $ = function (id) { return document.getElementById(id); };
  var MAX_SIDE = 1400;
  var newPhoto = null;
  var previewUrl = null;
  var editing = null; // plat en cours de modification, sinon null

  function say(text, isError) {
    $("message").textContent = text || "";
    $("message").classList.toggle("error", !!isError);
  }

  async function api(url, options) {
    var response;
    try {
      response = await fetch(url, options);
    } catch (e) {
      throw new Error("Pas de connexion internet. Réessayez.");
    }
    var data = await response.json().catch(function () { return {}; });
    if (response.ok) return data;
    if (response.status === 401 && url !== "/api/session") showLogin();
    if (response.status === 429) throw new Error("Trop d'essais. Attendez une minute.");
    throw new Error(data.erreur || "Une erreur est survenue. Réessayez.");
  }

  function showLogin() {
    $("loading").hidden = true;
    $("editor").hidden = true;
    $("list").hidden = true;
    $("logout").hidden = true;
    $("login").hidden = false;
  }

  function showPreview(src) {
    $("preview").hidden = !src;
    if (src) $("preview").src = src;
    else $("preview").removeAttribute("src");
    $("photo-label").textContent = src ? "Changer la photo" : "Ajouter une photo";
  }

  function button(text, label, className, onClick) {
    var el = document.createElement("button");
    el.type = "button";
    el.textContent = text;
    el.className = className;
    el.setAttribute("aria-label", label);
    el.addEventListener("click", onClick);
    return el;
  }

  function showList(plats) {
    $("plats").replaceChildren.apply($("plats"), plats.map(function (plat) {
      var item = document.createElement("li");
      var photo = document.createElement("img");
      var body = document.createElement("div");
      var nom = document.createElement("strong");
      var prix = document.createElement("span");
      var actions = document.createElement("div");
      photo.src = "/api/plat-photo/" + plat.photo;
      photo.alt = "";
      nom.textContent = plat.nom;
      prix.textContent = plat.prix;
      actions.className = "actions";
      actions.append(
        button("Modifier", "Modifier " + plat.nom, "", function () { openEditor(plat); }),
        button("Retirer", "Retirer " + plat.nom, "danger", function () { remove(plat, this); })
      );
      body.append(nom, prix, actions);
      item.append(photo, body);
      return item;
    }));
    $("state").textContent = !plats.length
      ? "Aucun plat affiché sur le site."
      : plats.length === 1 ? "1 plat affiché sur le site." : plats.length + " plats affichés sur le site.";
    $("loading").hidden = true;
    $("login").hidden = true;
    $("editor").hidden = true;
    $("logout").hidden = false;
    $("list").hidden = false;
    window.scrollTo(0, 0);
  }

  function openEditor(plat) {
    editing = plat;
    newPhoto = null;
    $("photo").value = "";
    $("nom").value = plat ? plat.nom : "";
    $("description").value = plat ? plat.description : "";
    $("prix").value = plat ? plat.prix : "";
    showPreview(plat ? "/api/plat-photo/" + plat.photo : "");
    $("editor-title").textContent = plat ? "Modifier le plat" : "Nouveau plat";
    $("publish").textContent = plat ? "Enregistrer" : "Publier";
    say("");
    $("list").hidden = true;
    $("editor").hidden = false;
    window.scrollTo(0, 0);
  }

  async function loadList() {
    // Le paramètre évite de lire une version gardée en cache
    var data = await api("/api/plat?t=" + Date.now());
    showList(data.plats);
  }

  function remove(plat, trigger) {
    if (!window.confirm("Retirer « " + plat.nom + " » du site ?")) return;
    busy(trigger, "Retrait…", async function () {
      var data = await api("/api/plat?id=" + encodeURIComponent(plat.id), { method: "DELETE" });
      showList(data.plats);
      say("Plat retiré. Il disparaît du site d'ici une minute.");
    });
  }

  // Réduit la photo du téléphone (souvent 5 Mo) avant l'envoi
  async function shrink(file) {
    var url = URL.createObjectURL(file);
    try {
      var img = new Image();
      img.src = url;
      await img.decode();
      var ratio = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      var canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * ratio);
      canvas.height = Math.round(img.naturalHeight * ratio);
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      var blob = await new Promise(function (resolve) { canvas.toBlob(resolve, "image/jpeg", 0.82); });
      if (!blob) throw new Error();
      return blob;
    } catch (e) {
      throw new Error("Cette photo ne peut pas être lue. Essayez-en une autre.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function busy(button, label, task) {
    var text = button.textContent;
    button.disabled = true;
    button.textContent = label;
    say("");
    try {
      await task();
    } catch (e) {
      say(e.message, true);
    } finally {
      button.disabled = false;
      button.textContent = text;
    }
  }

  $("photo").addEventListener("change", async function () {
    var file = this.files[0];
    if (!file) return;
    $("publish").disabled = true;
    say("Préparation de la photo…");
    try {
      newPhoto = await shrink(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(newPhoto);
      showPreview(previewUrl);
      say("");
    } catch (e) {
      say(e.message, true);
    } finally {
      $("publish").disabled = false;
    }
  });

  $("login").addEventListener("submit", function (event) {
    event.preventDefault();
    busy(this.querySelector("button"), "Connexion…", async function () {
      await api("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motDePasse: $("password").value }),
      });
      $("password").value = "";
      await loadList();
    });
  });

  $("editor").addEventListener("submit", function (event) {
    event.preventDefault();
    busy($("publish"), "Publication…", async function () {
      if (!newPhoto && !editing) throw new Error("Ajoutez une photo du plat.");
      var form = new FormData();
      ["nom", "description", "prix"].forEach(function (id) { form.append(id, $(id).value); });
      if (editing) form.append("id", editing.id);
      if (newPhoto) form.append("photo", newPhoto, "plat.jpg");
      var data = await api("/api/plat", { method: "POST", body: form });
      showList(data.plats);
      say("C'est publié ! Visible sur le site d'ici une minute.");
    });
  });

  $("add").addEventListener("click", function () { openEditor(null); });

  $("cancel").addEventListener("click", function () {
    $("editor").hidden = true;
    $("list").hidden = false;
    say("");
  });

  $("logout").addEventListener("click", function () {
    busy($("logout"), "…", async function () {
      await api("/api/session", { method: "DELETE" });
      showLogin();
    });
  });

  api("/api/session")
    .then(function (data) { return data.connecte ? loadList() : showLogin(); })
    .catch(function (e) {
      showLogin();
      say(e.message, true);
    });
})();
