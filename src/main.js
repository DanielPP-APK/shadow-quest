import '@fontsource/jacquard-24/latin-400.css';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import './styles/style.css';
import { Game } from './core/Game.js';

const el = (id) => document.getElementById(id);
const game = new Game({ canvas: el('screen'), hud: el('hud'), touch: el('touch'), menus: el('menus') });

// Handy for debugging; removed from production builds.
if (import.meta.env.DEV) window.game = game;
