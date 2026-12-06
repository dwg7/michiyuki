// src/maplibre.ts
import {
  cameraOfMapView,
  compileTour,
  groundOf,
  isShotControlEvent,
  parseShotScript,
  playShots,
  ShotControl,
  timelineOnMap
} from "./michiyuki.js";
var idle = (map) => map.loaded() ? Promise.resolve() : new Promise((resolve) => {
  map.once("idle", () => resolve());
});
function countedGround(map, report) {
  const ground = groundOf(map);
  const bounds = map.getBounds(), ready = map.areTilesLoaded();
  return (lng, lat) => {
    const h = ground(lng, lat);
    report.samples++;
    if (h === null || h === 0 || !ready || !bounds.contains([lng, lat])) report.unverified++;
    return h;
  };
}
async function attachTour(map, options) {
  if (options.url === void 0 === (options.tour === void 0)) throw new Error("attachTour: give one of url and tour");
  const control = options.control === false ? null : new ShotControl();
  if (control) {
    map.addControl(control, options.control || "top-right");
    control.show({ kind: "loading" });
  }
  let input;
  let script, compiled = null, terrain = null;
  let warnings = [];
  let handle = null;
  const build = async () => {
    await idle(map);
    warnings = [];
    compiled = null;
    terrain = null;
    if (typeof input === "object" && input !== null && "beats" in input) {
      const canvas = map.getCanvas();
      const hasTerrain = !!map.getTerrain();
      let ground = options.groundAt;
      if (!ground && hasTerrain) ground = countedGround(map, terrain = { samples: 0, unverified: 0 });
      const c = map.getCenter();
      compiled = compileTour(input, {
        viewport: { width: canvas.clientWidth, height: canvas.clientHeight },
        world: { ...options.world, ground: ground ? (lng, lat) => ground(lng, lat) ?? null : () => 0 },
        start: cameraOfMapView({ lng: c.lng, lat: c.lat, zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() }, canvas.clientHeight)
      });
      script = compiled.script;
      warnings.push(...compiled.diagnostics.map((d) => `${d.layer}${d.beat === null ? "" : `, beat ${d.beat + 1}`}: ${d.message}`));
      if (terrain && terrain.unverified > 0) warnings.push(`terrain was not ready when the plan was compiled: ${terrain.unverified} of ${terrain.samples} ground heights are unverified (recompile() after it has loaded, or compile ahead of time)`);
    } else {
      const parsed = parseShotScript(input);
      script = parsed;
      warnings.push(...parsed.warnings);
    }
  };
  const length = () => script.shots.reduce((sum, shot) => sum + shot.duration_s, 0);
  const ready = () => control?.show({ kind: "ready", count: script.shots.length, duration: length() });
  const stop = () => {
    handle?.();
  };
  const play = () => {
    stop();
    let index = 0;
    const extra = options.play ?? {};
    const ground = options.groundAt;
    const started = playShots(map, script, {
      ...extra,
      ...ground ? { groundAt: ground } : {},
      rate: extra.rate ?? control?.rate ?? 1,
      ignoreInput: (event) => isShotControlEvent(event) || (extra.ignoreInput?.(event) ?? false),
      onShot: (i, shot) => {
        index = i;
        extra.onShot?.(i, shot);
      },
      onFrame: (time, duration) => {
        control?.show({ kind: "playing", index, count: script.shots.length, type: script.shots[index].type, time, duration, rate: handle?.rate() ?? 1 });
        extra.onFrame?.(time, duration);
      },
      onEnd: (reason) => {
        handle = null;
        control?.show(reason === "done" ? { kind: "done", duration: started.duration } : { kind: reason, time: started.time(), duration: started.duration });
        extra.onEnd?.(reason);
      }
    });
    handle = started;
    return started;
  };
  if (control) {
    control.onButton = () => {
      if (handle) stop();
      else play();
    };
    control.onSeek = (fraction) => handle?.seek(fraction * handle.duration);
    control.onRate = (rate) => handle?.setRate(rate);
  }
  try {
    if (options.url !== void 0) {
      const response = await fetch(options.url);
      if (!response.ok) throw new Error(`${options.url}: HTTP ${response.status}`);
      input = await response.json();
    } else input = options.tour;
    await build();
    timelineOnMap(map, script, options.groundAt).restore();
  } catch (error) {
    control?.show({ kind: "error", message: error instanceof Error ? error.message : String(error) });
    throw error;
  }
  ready();
  return {
    get script() {
      return script;
    },
    get compiled() {
      return compiled;
    },
    get terrain() {
      return terrain;
    },
    get warnings() {
      return warnings;
    },
    control,
    play,
    stop,
    async recompile() {
      stop();
      control?.show({ kind: "loading" });
      await build();
      ready();
    },
    remove() {
      stop();
      if (control) map.removeControl(control);
    }
  };
}
export {
  attachTour
};
