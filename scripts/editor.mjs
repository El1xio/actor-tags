import { normalize, parseInput, addTags } from "./tags.mjs";
import { ID, L, getTags, allTags, chip, chipList } from "./common.mjs";

const WIDTH = 300;

/** Fenêtres ouvertes, par identifiant d'acteur. */
const editors = new Map();

/** Petite fenêtre d'édition des tags d'un acteur. */
class TagEditor extends foundry.applications.api.ApplicationV2 {
  constructor(actor) {
    super({ id: `actor-tags-editor-${actor.id}` });
    this.actor = actor;
    this.tags = [...getTags(actor)];
    this.#input.addEventListener("input", () => this.refresh());
    this.#input.addEventListener("keydown", event => {
      if ( (event.key !== "Enter") || event.isComposing ) return;
      event.preventDefault();
      this.#add(parseInput(this.#input.value));
    });
  }

  static DEFAULT_OPTIONS = {
    classes: ["actor-tags-editor"],
    window: { icon: "fa-solid fa-tags", minimizable: false },
    position: { width: WIDTH, height: "auto" }
  };

  /** Nombre d'enregistrements en cours. */
  #saving = 0;

  #current = chipList("current");
  #heading = document.createElement("span");
  #suggestions = chipList("suggestions");
  #input = document.createElement("input");

  get title() {
    return `${L("Edit")} : ${this.actor.name}`;
  }

  async _renderHTML() {
    const input = this.#input;
    input.type = "text";
    input.placeholder = L("Placeholder");
    input.autocomplete = "off";
    this.#heading.className = "actor-tags-heading";
    this.#heading.textContent = L("Existing");
    const body = document.createElement("div");
    body.className = "actor-tags-panel";
    body.append(this.#current, input, this.#heading, this.#suggestions);
    this.refresh();
    return body;
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    editors.set(this.actor.id, this);
  }

  _onClose(options) {
    super._onClose(options);
    if ( editors.get(this.actor.id) === this ) editors.delete(this.actor.id);
  }

  focus() {
    this.#input.focus();
  }

  /** Reprend les tags enregistrés, sauf si une modification locale est encore en route. */
  sync() {
    if ( !this.#saving ) this.tags = [...getTags(this.actor)];
    if ( !this.rendered ) return;
    this._updateFrame({ window: { title: this.title } });
    this.refresh();
  }

  refresh() {
    this.#current.replaceChildren(...this.tags.map(tag => chip(tag, {
      active: true, icon: "fa-solid fa-xmark", label: L("Remove", { tag })
    }, () => {
      this.#save(this.tags.filter(t => t !== tag));
      this.focus();
    })));
    const own = new Set(this.tags.map(normalize));
    const typed = normalize(this.#input.value.replace(/^\s*#/, ""));
    const others = allTags().filter(t => !own.has(t.key) && t.key.includes(typed));
    this.#suggestions.replaceChildren(...others.map(t =>
      chip(t.tag, { count: t.count }, () => this.#add([t.tag]))));
    this.#heading.hidden = !others.length;
  }

  #add(names) {
    const next = addTags(this.tags, names, allTags().map(t => t.tag));
    this.#input.value = "";
    if ( next.length > this.tags.length ) this.#save(next);
    else this.refresh();
    this.focus();
  }

  async #save(next) {
    this.tags = next;
    this.refresh();
    this.#saving++;
    try {
      await this.actor.setFlag(ID, "tags", next);
    } catch(err) {
      ui.notifications.error(err.message);
    } finally {
      this.#saving--;
    }
    this.sync();
  }
}

/** Ouvre la fenêtre des tags d'un acteur sous le bouton cliqué, ou ramène devant celle déjà ouverte. */
export async function openEditor(anchor, actor) {
  let editor = editors.get(actor.id);
  if ( editor ) await editor.render({ force: true });
  else {
    const rect = anchor.getBoundingClientRect();
    editor = new TagEditor(actor);
    editors.set(actor.id, editor); // Dès maintenant, pour qu'un double-clic n'en crée pas deux.
    await editor.render({ force: true, position: { left: Math.max(0, rect.right - WIDTH), top: rect.bottom + 4 } });
  }
  editor.focus();
}

/** Met à jour toutes les fenêtres ouvertes après un changement de tags ou de nom. */
export function syncEditors() {
  for ( const editor of editors.values() ) editor.sync();
}

export function closeEditor(actor) {
  editors.get(actor.id)?.close();
}
