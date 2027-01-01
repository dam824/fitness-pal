// Sortie muette réservée à Playwright. Aucun accès au périphérique sonore de la machine.
export async function silence(page) {
  await page.addInitScript(() => {
    window.AudioContext = class SilentAudioContext {
      currentTime = 0
      state = 'running'
      createOscillator() {
        return { frequency: { value: 0 }, connect: (target) => target, start() {}, stop() {} }
      }
      createGain() {
        return { gain: { value: 0, exponentialRampToValueAtTime() {} }, connect() {} }
      }
      async close() {}
    }
  })
}
