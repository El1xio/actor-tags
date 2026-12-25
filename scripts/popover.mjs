let lastClosed = { key: null, time: 0 };

/**
 * Ouvre un petit panneau à côté d'un bouton. L'API popover native le place au-dessus de tout
 * et le ferme au clic extérieur ou avec Échap.
 */
export function openPopover(anchor, key, children) {
  // Recliquer sur le bouton ferme déjà le panneau (clic extérieur) : ne pas le rouvrir aussitôt.
  if ( (lastClosed.key === key) && (performance.now() - lastClosed.time < 400) ) {
    lastClosed.key = null;
    return;
  }

  const doc = anchor.ownerDocument;
  const rect = anchor.getBoundingClientRect();
  const panel = doc.createElement("div");
  panel.className = "actor-tags-popover actor-tags-panel";
  panel.popover = "auto";
  panel.append(...children);
  // Les raccourcis de Foundry ne doivent pas réagir à la saisie.
  panel.addEventListener("keydown", event => event.stopPropagation());
  // « beforetoggle » est synchrone : il précède toujours le clic qui a provoqué la fermeture.
  panel.addEventListener("beforetoggle", event => {
    if ( event.newState === "closed" ) lastClosed = { key, time: performance.now() };
  });
  panel.addEventListener("toggle", event => {
    if ( event.newState === "closed" ) panel.remove();
  });
  doc.body.append(panel);
  panel.showPopover();

  const { clientWidth, clientHeight } = doc.documentElement;
  const { width } = panel.getBoundingClientRect();
  panel.style.left = `${Math.max(8, Math.min(rect.right - width, clientWidth - width - 8))}px`;
  // Ancré vers le haut dans la moitié basse de l'écran, pour rester visible quand la liste grandit.
  if ( rect.top > clientHeight / 2 ) panel.style.bottom = `${clientHeight - rect.top + 4}px`;
  else panel.style.top = `${rect.bottom + 4}px`;
}
