import { Game } from './game/Game.js';
import { audio } from './core/Audio.js';

/** Boot Dungeon Legion */
async function boot() {
  // Unlock audio on first gesture
  const unlock = async () => {
    await audio.resume();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);

  // PWA service worker — clear stale localhost caches (Live Server shares origin)
  if ('serviceWorker' in navigator) {
    try {
      const host = location.hostname;
      if (host === 'localhost' || host === '127.0.0.1') {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
        if (window.caches) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
      }
      await navigator.serviceWorker.register('./sw.js');
    } catch (_) { /* optional */ }
  }

  const canvas = document.getElementById('game-canvas');
  const game = new Game(canvas);
  await game.init();

  // Prevent context menu on long press
  window.addEventListener('contextmenu', (e) => e.preventDefault());
}

boot().catch((err) => {
  console.error(err);
  const t = document.getElementById('loading-text');
  if (t) t.textContent = 'Failed to load. Please refresh.';
});
