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

  async function pointer(fonction, message) {
    el("arrivee").disabled = el("depart").disabled = true;
    const { error } = await base.rpc(fonction);
    el("confirmation").textContent = error ? error.message : message;
    await actualiser();
  }

  el("arrivee").onclick = () => pointer("pointer_arrivee",
    "Votre arrivée a été enregistrée avec succès. Bonne journée !");
  el("depart").onclick = () => pointer("pointer_depart",
    "Votre départ a été enregistré. Bonne fin de journée !");

  new MutationObserver(() => {
    el("confirmation").textContent = "";
    if (!zone.hidden) actualiser();
  }).observe(zone, { attributes: true, attributeFilter: ["hidden"] });
  if (!zone.hidden) actualiser();
})();
