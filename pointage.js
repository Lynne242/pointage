(() => {
  const zone = document.getElementById("accueil");
  const boite = document.createElement("div");
  boite.innerHTML = `
    <p id="statut"></p>
    <button id="arrivee" style="background:#137a43" disabled>Pointer mon arrivée</button>
    <button id="depart" disabled>Pointer mon départ</button>
    <p id="confirmation" role="status"></p>`;
  zone.insertBefore(boite, document.getElementById("sortir"));

  const el = id => document.getElementById(id);
  const fuseau = "Africa/Brazzaville";
  const heure = h => new Date(h).toLocaleTimeString("fr-FR",
    { timeZone: fuseau, hour: "2-digit", minute: "2-digit" });
  const dire = texte => el("confirmation").textContent = texte;

  async function actualiser() {
    const { data: { session } } = await base.auth.getSession();
    if (!session) return;
    const jour = new Intl.DateTimeFormat("en-CA", { timeZone: fuseau }).format(new Date());
    const { data, error } = await base.from("pointages")
      .select("arrivee, depart")
      .eq("employe_id", session.user.id).eq("jour", jour).maybeSingle();
    if (error) { el("statut").textContent = "Erreur : " + error.message; return; }
    el("arrivee").disabled = !!data;
    el("depart").disabled = !data || !!data.depart;
    el("statut").textContent = !data ? "Vous n’avez pas encore pointé aujourd’hui."
      : "Arrivée : " + heure(data.arrivee)
        + (data.depart ? " · Départ : " + heure(data.depart) : "");
  }

  const position = () => new Promise((ok, non) =>
    navigator.geolocation.getCurrentPosition(ok, non,
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }));

  async function pointer(type, message) {
    el("arrivee").disabled = el("depart").disabled = true;
    dire("Recherche de votre position…");
    try {
      const { coords } = await position();
      const { data, error } = await base.rpc("pointer_gps", {
        p_type: type, p_lat: coords.latitude,
        p_lng: coords.longitude, p_precision: coords.accuracy
      });
      dire(error ? error.message : data.ok ? message : data.message);
    } catch (e) {
      dire(e.code === 1
        ? "Autorisez la localisation pour pointer."
        : "Position introuvable. Activez le GPS et réessayez.");
    }
    await actualiser();
  }

  el("arrivee").onclick = () => pointer("arrivee",
    "Votre arrivée a été enregistrée avec succès. Bonne journée !");
  el("depart").onclick = () => pointer("depart",
    "Votre départ a été enregistré. Bonne fin de journée !");

  new MutationObserver(() => {
    dire("");
    if (!zone.hidden) actualiser();
  }).observe(zone, { attributes: true, attributeFilter: ["hidden"] });
  if (!zone.hidden) actualiser();
})();
