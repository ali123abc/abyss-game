// Everything about a cell that is only for looks: its surface, its eyes and its trims. None of it changes how strong a cell is.
// The shapes are built in js/trims.js, and the surfaces are drawn by the body's shader in js/cell.js.

// name, number the shader knows it by
export const SURFACES = [['Clear jelly', 0], ['Smooth', 1], ['Pebbled', 2], ['Ridged', 3], ['Velvet', 4], ['Pearly', 5], ['Dimpled', 6]];
export const EYES = ['Round', 'Slit', 'Wide', 'Star', 'Ringed', 'Sleepy', 'Bead'];
// at = where a new one goes, reach = how far it sticks out, so that it can be grabbed anywhere along its length
export const TRIMS = {
  pearls: { name: 'Pearls', at: 1.9, reach: .15, text: 'A string of beads along your side.' },
  threads: { name: 'Threads', at: 2.6, reach: 1.1, text: 'Fine threads that trail in the water.' },
  curl: { name: 'Curl', at: 2.3, reach: .6, text: 'A tendril with a curled tip.' },
  rosette: { name: 'Rosette', at: 1.4, reach: .3, text: 'A small ring of soft petals.' },
  leaves: { name: 'Leaves', at: 2, reach: .6, text: 'Three soft leaves on one stem.' },
  fan: { name: 'Fan', at: 1.6, reach: .5, text: 'A row of rounded sails.' },
  freckles: { name: 'Freckles', at: 1.2, reach: 0, text: 'Raised dots scattered on your back.' },
  bright: { name: 'Bright spots', at: 2.2, reach: 0, text: 'Pale spots on your back that catch the light.' },
};
export const MOST = 8;   // trims on one cell. A pair counts once

// the parts of a design that are only for looks, besides its three colours and its pattern
export const STYLE = ['op', 'skin', 'ss', 'es', 'ec', 'trims'];
export const copyTrims = c => c.trims ? { ...c, trims: c.trims.map(p => ({ ...p })) } : c;

// drops anything in a saved design that this version of the game does not know, so that a look can never stop a save from opening
export function cleanStyle(c) {
  const num = (k, a, b) => { if (c[k] == null) return; if (Number.isFinite(c[k])) c[k] = Math.max(a, Math.min(b, c[k])); else delete c[k]; }, hex = s => /^#[0-9a-f]{6}$/i.test(s);
  num('op', 0, 1); num('ss', .5, 2); if (c.skin != null && !SURFACES.some(s => s[1] === c.skin)) delete c.skin; if (c.es != null && !EYES[c.es]) delete c.es; if (c.ec && !hex(c.ec)) delete c.ec;
  if (c.trims != null) c.trims = Array.isArray(c.trims) ? c.trims.filter(p => TRIMS[p?.t] && Number.isFinite(p.a)).slice(0, MOST) : []; for (const p of [...c.parts || [], ...c.trims || []]) if (p?.c && !hex(p.c)) delete p.c;
  return c;
}
