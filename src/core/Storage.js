const KEY = 'shadow-quest';
const DEFAULTS = { music: true, sfx: true, best: 0, fps: 60, power: 'auto' };

/** Settings and best score. Falls back to memory when storage is blocked. */
export function loadSave() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function writeSave(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Private mode or blocked storage: the game still works for this visit.
  }
}
