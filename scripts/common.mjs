import { normalize } from "./tags.mjs";

export const ID = "actor-tags";
export const L = (key, data) => data ? game.i18n.format(`ACTORTAGS.${key}`, data) : game.i18n.localize(`ACTORTAGS.${key}`);

export function getTags(actor) {
  const tags = actor.flags?.[ID]?.tags;
  return Array.isArray(tags) ? tags : [];
}

/** Tous les tags des acteurs visibles, avec leur nombre d'utilisations, triés par nom. */
export function allTags() {
  const found = new Map();
  for ( const actor of game.actors ) {
    if ( !actor.visible ) continue;
    for ( const tag of getTags(actor) ) {
      const key = normalize(tag);
      const entry = found.get(key) ?? { tag, key, count: 0 };
      entry.count++;
      found.set(key, entry);
    }
  }
  return [...found.values()].sort((a, b) => a.tag.localeCompare(b.tag, game.i18n.lang));
}

export function chip(text, { count, active = false, icon, label } = {}, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "actor-tags-chip";
  button.classList.toggle("active", active);
  button.append(text);
  if ( count ) {
    const small = document.createElement("small");
    small.textContent = count;
    button.append(small);
  }
  if ( icon ) {
    const i = document.createElement("i");
    i.className = icon;
    button.append(i);
  }
  if ( label ) button.title = label;
  button.addEventListener("click", onClick);
  return button;
}

export function chipList(...classes) {
  const div = document.createElement("div");
  div.classList.add("actor-tags-list", ...classes);
  return div;
}
