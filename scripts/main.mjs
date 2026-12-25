import { normalize, parseQuery, matchesQuery, toggleInQuery } from "./tags.mjs";
import { ID, L, getTags, allTags, chip, chipList } from "./common.mjs";
import { openEditor, syncEditors, closeEditor } from "./editor.mjs";
import { openPopover } from "./popover.mjs";

/* ---------------------------------- Données ---------------------------------- */

const canUse = () => game.user.isGM || game.settings.get(ID, "players");

/* ------------------------------- Initialisation ------------------------------ */

Hooks.once("init", () => {
  game.settings.register(ID, "players", {
    name: "ACTORTAGS.Settings.Players.Name",
    hint: "ACTORTAGS.Settings.Players.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    requiresReload: true
  });
});

// Au « setup », le système a déjà pu remplacer CONFIG.ui.actors, et la barre latérale n'est pas encore construite.
Hooks.once("setup", () => {
  if ( !canUse() ) return;
  const cls = CONFIG.ui.actors;

  // Rafraîchir la liste (chez tous les clients) quand les tags d'un acteur changent.
  cls.DEFAULT_OPTIONS = {
    ...cls.DEFAULT_OPTIONS,
    renderUpdateKeys: [...(cls.DEFAULT_OPTIONS.renderUpdateKeys ?? []), `flags.${ID}`]
  };

  // Si la méthode est héritée, on résout le parent à chaque appel : les modules qui l'enveloppent (Babele) restent actifs.
  const proto = cls.prototype;
  const own = Object.hasOwn(proto, "_matchSearchEntries") ? proto._matchSearchEntries : null;
  proto._matchSearchEntries = function(query, entryIds, folderIds, autoExpandIds, options) {
    const original = own ?? Object.getPrototypeOf(proto)._matchSearchEntries;
    original.call(this, query, entryIds, folderIds, autoExpandIds, options);
    matchTags(this, query, entryIds, folderIds, autoExpandIds);
  };

  Hooks.on("renderActorDirectory", onRenderDirectory);
  Hooks.on("getActorSheetHeaderButtons", onSheetV1Buttons);
  Hooks.on("renderActorSheetV2", onRenderSheetV2);
  Hooks.on("updateActor", (actor, changes) => {
    if ( ("name" in changes) || foundry.utils.hasProperty(changes, `flags.${ID}`) ) syncEditors();
  });
  Hooks.on("deleteActor", actor => closeEditor(actor));
});

/* ---------------------------------- Recherche -------------------------------- */

function matchTags(app, rgx, entryIds, folderIds, autoExpandIds) {
  const explicit = parseQuery(app.element?.querySelector("search input")?.value ?? "");
  const known = explicit ? new Set(allTags().map(t => t.key)) : null;
  for ( const actor of game.actors ) {
    if ( entryIds.has(actor.id) || !actor.visible ) continue;
    const tags = getTags(actor);
    const match = explicit
      ? matchesQuery(explicit, actor.name, tags, known)
      : tags.some(t => rgx.test(normalize(t)));
    if ( !match ) continue;
    entryIds.add(actor.id);
    for ( let folder = actor.folder; folder; folder = folder.folder ) {
      folderIds.add(folder.id);
      autoExpandIds.add(folder.id);
    }
  }
}

/* -------------------------------- Barre latérale ------------------------------ */

function iconButton(classes, label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = classes;
  button.dataset.tooltip = label;
  button.setAttribute("aria-label", label);
  button.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    onClick(button);
  });
  return button;
}

function onRenderDirectory(app, html) {
  const root = html instanceof HTMLElement ? html : html[0];

  const search = root.querySelector(".directory-header search");
  if ( search && !search.querySelector(".actor-tags-filter") ) {
    const button = iconButton("inline-control icon fa-solid fa-tags actor-tags-filter", L("Filter"),
      anchor => openFilter(anchor, search.querySelector("input")));
    search.querySelector("input").after(button);
  }

  for ( const li of root.querySelectorAll(".directory-item.entry[data-entry-id]") ) {
    if ( li.querySelector(".actor-tags-button") ) continue;
    const actor = game.actors.get(li.dataset.entryId);
    if ( !actor ) continue;
    const tags = getTags(actor);
    if ( !actor.isOwner && !tags.length ) continue;
    const button = iconButton("inline-control icon fa-solid fa-tag actor-tags-button",
      tags.length ? tags.join(", ") : L("Edit"), anchor => openEditor(anchor, actor));
    button.classList.toggle("has-tags", tags.length > 0);
    button.disabled = !actor.isOwner;
    li.append(button);
  }
}

/* ------------------------------------ Fiches ---------------------------------- */

/** L'acteur du monde derrière une fiche (un token non lié renvoie à son acteur d'origine). */
function worldActor(sheet) {
  const actor = sheet.actor ?? sheet.document;
  if ( !actor || actor.pack ) return null;
  const base = game.actors.get(actor.id);
  return base?.isOwner ? base : null;
}

function onSheetV1Buttons(app, buttons) {
  const actor = worldActor(app);
  if ( !actor || buttons.some(b => b.class === "actor-tags-sheet") ) return;
  buttons.unshift({
    label: "",
    tooltip: L("Edit"),
    class: "actor-tags-sheet",
    icon: "fas fa-tag",
    onclick: event => openEditor(event.currentTarget, actor)
  });
}

function onRenderSheetV2(app) {
  const header = app.element?.querySelector(":scope > .window-header");
  const actor = worldActor(app);
  if ( !header || !actor || header.querySelector(".actor-tags-sheet") ) return;
  const button = iconButton("header-control icon fa-solid fa-tag actor-tags-sheet", L("Edit"),
    anchor => openEditor(anchor, actor));
  const next = header.querySelector("[data-action=toggleControls], [data-action=close]");
  if ( next ) next.before(button);
  else header.append(button);
}

/* ------------------------------------ Menus ----------------------------------- */

function openFilter(anchor, input) {
  const list = chipList("suggestions");
  const refresh = () => {
    const active = new Set(parseQuery(input.value)?.tags ?? []);
    const tags = allTags();
    if ( !tags.length ) return list.replaceChildren(L("None"));
    list.replaceChildren(...tags.map(t => chip(t.tag, { count: t.count, active: active.has(t.key) }, () => {
      input.value = toggleInQuery(input.value, t.tag);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      refresh();
    })));
  };
  refresh();
  const title = document.createElement("strong");
  title.textContent = L("Filter");
  openPopover(anchor, "filter", [title, list]);
}
