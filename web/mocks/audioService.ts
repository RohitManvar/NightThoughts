// The demo never opens a microphone or plays sound: it runs the clock only.
import { sampleLevel } from './samples';

let timer: ReturnType<typeof setInterval> | undefined;
const every = (fn: () => void) => {
  clearInterval(timer);
  timer = setInterval(fn, 100);
};

const player = { position: 0, duration: 12, paused: false };

export const audioService = {
  async start(onTick: (seconds: number, level: number) => void) {
    const began = Date.now();
    every(() => {
      const t = (Date.now() - began) / 1000;
      onTick(t, sampleLevel(t, 1));
    });
    return 'demo';
  },
  async stop() {
    clearInterval(timer);
  },
  async discard() {},
  async play(
    _path: string,
    onProgress: (seconds: number, duration: number) => void,
    onEnd: () => void,
  ) {
    Object.assign(player, { position: 0, paused: false });
    every(() => {
      if (player.paused) return;
      player.position += 0.1;
      if (player.position >= player.duration) {
        clearInterval(timer);
        onEnd();
      } else {
        onProgress(player.position, player.duration);
      }
    });
  },
  async pause() {
    player.paused = true;
  },
  async resume() {
    player.paused = false;
  },
  async seek(seconds: number) {
    player.position = seconds;
  },
  async stopPlay() {
    clearInterval(timer);
  },
};
