import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

function setup(fail = false) {
  const gains: { gain: { value: number; setTargetAtTime: () => void }; connect: () => void }[] = [];
  const media: { src: string; loop: boolean; paused: boolean; play: () => Promise<void>; addEventListener: () => void }[] = [];
  class FakeAudio {
    src: string; loop = false; paused = true; preload = "";
    constructor(src: string) { this.src = src; media.push(this); }
    addEventListener() {}
    play() { if (fail) return Promise.reject(new Error("unsupported")); this.paused = false; return Promise.resolve(); }
  }
  class Context {
    state = "running"; currentTime = 0; sampleRate = 8; destination = {};
    createGain() { const g = { gain: { value: 0, setTargetAtTime() {} }, connect() {}, disconnect() {} }; gains.push(g); return g; }
    createBuffer() { return { getChannelData: () => new Float32Array(8) }; }
    createMediaElementSource() { return { connect() {} }; }
    resume() {} suspend() {}
  }
  const sandbox: any = { PG: {}, AudioContext: Context, Audio: FakeAudio, setInterval() {}, setTimeout() {}, console, Math, Float32Array, Promise };
  sandbox.window = sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(process.cwd(), "public/game/js/audio.js"), "utf8"), sandbox);
  sandbox.PG.audio.init();
  return { a: sandbox.PG.audio, gains, media };
}

describe("race soundtrack", () => {
  it("loops the user track via the music bus and honours volume and mute", async () => {
    const { a, gains, media } = setup();
    a.playRaceMusic("hub"); await Promise.resolve();
    expect(media[0].src).toBe("/game/pakjesrace-suno.m4a"); expect(media[0].loop).toBe(true);
    expect(a.track).toBe("suno-race");
    a.setMusicVol(0.4); expect(gains[1].gain.value).toBe(0.2);
    a.setMute("music", true); expect(gains[1].gain.value).toBe(0);
    a.setMute("music", false); expect(gains[1].gain.value).toBe(0.2);
    a.playRaceMusic("battle"); expect(media).toHaveLength(1);
  });
  it("falls back to procedural music if the recording cannot play", async () => {
    const { a } = setup(true);
    a.playRaceMusic("hub"); await new Promise(resolve => setTimeout(resolve, 0));
    expect(a.track).toBe("hub");
  });
});
