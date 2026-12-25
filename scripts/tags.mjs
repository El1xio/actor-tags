/** Logique pure des tags (sans dépendance à Foundry, donc testable seule). */

/** Forme de comparaison : sans accents, sans casse, espaces réduits. */
export function normalize(text) {
  return String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, " ").toLowerCase();
}

/** Découpe une saisie en tags propres : « #Gang, mort » → ["Gang", "mort"]. */
export function parseInput(text) {
  return String(text ?? "").split(/[,;#]/).map(t => t.trim().replace(/\s+/g, " ")).filter(Boolean);
}

/** Ajoute des tags sans doublon, en reprenant l'orthographe d'un tag déjà connu. */
export function addTags(current, added, known = []) {
  const result = [...current];
  const keys = new Set(current.map(normalize));
  for ( const tag of added ) {
    const key = normalize(tag);
    if ( !key || keys.has(key) ) continue;
    keys.add(key);
    result.push(known.find(k => normalize(k) === key) ?? tag);
  }
  return result;
}

/**
 * Analyse une recherche contenant « # » : « marc #gang #mort » → { text: "marc", tags: ["gang", "mort"] }.
 * Renvoie null si la recherche ne vise pas explicitement les tags.
 */
export function parseQuery(query) {
  if ( !query.includes("#") ) return null;
  const [text, ...tags] = query.split("#").map(normalize);
  return { text, tags: tags.filter(Boolean) };
}

/**
 * L'acteur correspond-il à la recherche explicite ? Tous les tags demandés sont requis.
 * Un tag qui existe tel quel est comparé exactement (« #mort » n'attrape pas « mortel ») ;
 * sinon, une partie du tag suffit.
 */
export function matchesQuery({ text, tags }, name, actorTags, knownKeys) {
  const own = actorTags.map(normalize);
  if ( !own.length || !normalize(name).includes(text) ) return false;
  return tags.every(t => knownKeys.has(t) ? own.includes(t) : own.some(o => o.includes(t)));
}

/** Ajoute ou retire « #tag » d'une recherche. */
export function toggleInQuery(query, tag) {
  const [text, ...tags] = query.split("#").map(t => t.trim());
  const key = normalize(tag);
  const kept = tags.filter(t => t && (normalize(t) !== key));
  if ( kept.length === tags.filter(Boolean).length ) kept.push(tag);
  return [text, ...kept.map(t => `#${t}`)].filter(Boolean).join(" ");
}
