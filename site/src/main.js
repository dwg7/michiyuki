// The michiyuki demo site. One page that loads every tour: the page is the
// vessel, the tours are data. It imports michiyuki from this repository's
// src/, so the site always runs the latest development version on main.
import "maplibre-gl/dist/maplibre-gl.css";
import { AttributionControl, Map, NavigationControl, setWorkerUrl } from "maplibre-gl";
import workerCode from "maplibre-gl/dist/maplibre-gl-worker.mjs?raw";
import "maplibre-gl-tile-tachometer-control/style.css";
import { TileTachometerControl } from "maplibre-gl-tile-tachometer-control";
import { attachTour, coarseGround } from "../../src/maplibre.ts";
import nemuroWakkanai from "../../examples/plans/nemuro-wakkanai.json";

// The whole site is one file, so MapLibre's worker comes from a blob of its
// own code, embedded by the build, not from a second file on the server.
setWorkerUrl(URL.createObjectURL(new Blob([workerCode], { type: "text/javascript" })));


const AKIHABARA = { center: [139.772, 35.7], zoom: 15.5, pitch: 55 };
const TOKYO_STATION = { center: [139.7669, 35.6811], zoom: 15, pitch: 50 };
const MURORAN = { center: [140.9737, 42.3152], zoom: 13, pitch: 52 };
const KAWAZU = { center: [138.9405, 34.7915], zoom: 14.5, pitch: 55 };
const CHITOSE = { center: [141.69, 42.78], zoom: 12, pitch: 55 };
const NAGASAKI = { center: [129.834, 32.693], zoom: 13, pitch: 55 }; // Fukahori, where the shipyards tour opens
const ARIAKE = { center: [130.2, 32.8], zoom: 11, pitch: 55 }; // the Ariake Sea, where the Unzen tour opens
const NAGASAKI_ALL = { center: [129.55, 33.0], zoom: 8.3, pitch: 60 }; // the whole prefecture from far above
const NEMURO = { center: [145.6, 43.35], zoom: 11, pitch: 60 }; // off the town, where the coast flight opens

const OSM_CREDIT = '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>';
const COAST_CREDIT = 'Flight line processed from Global Map Japan © <a href="https://www.gsi.go.jp/kankyochiri/gm_jpn.html">Geospatial Information Authority of Japan</a>';
const OPEN_NAGASAKI_CREDIT = "Shipyard positions measured on the dorayaki-nagasaki tileset (point cloud: Nagasaki Prefecture, Open Nagasaki, CC BY 4.0)";

// A tour: a name, one line on what to look for, where the map stands while it
// loads, and the tour itself (a shot script embedded in the page). A tour
// kept in michiyuki-tours instead gives the address of its shot script
// (url), and the page fetches it when the tour is chosen. A tour that is a
// plan is compiled in the page: `line` names the plan's line whose ground is
// fetched first, in a few coarse elevation tiles.
const TOURS = [
  {
    id: "radio-department", group: "Radio department", name: "Radio department",
    look: "One hundred and thirty-five seconds over Akihabara. Down from high over Suehirocho, then a run along Chuo-dori at 44 m, a stop beside Radio Kaikan, the radio buildings, the station and Manseibashi passing sideways, and the camera pulls up and back.",
    view: AKIHABARA, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/radio-department/2026-12-09.1/shots.json",
  },
  {
    id: "kawazu-loop", group: "Kawazu loop bridge", name: "Kawazu loop bridge",
    look: "A driver's run down Route 414's double loop in Kawazu, Shizuoka. The whole spiral from across the river, then on the road itself, looking along it: twice round as it descends, and out along the valley.",
    view: KAWAZU, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/kawazu-loop/2026-12-09.1/shots.json", attribution: OSM_CREDIT,
  },
  {
    id: "new-chitose-haneda", group: "Flights", name: "New Chitose to Haneda",
    look: "A flight from New Chitose to Haneda at an airliner's pace: off the runway, south along the Pacific side of Honshu, and down Tokyo Bay to land. About seventeen minutes. The flight's shot file is heavy, so the page loads it only when you pick this tour.",
    view: CHITOSE, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/new-chitose-haneda/2026-12-11.1/shots.json",
  },
  {
    id: "nemuro-wakkanai", group: "Flights", name: "Nemuro to Wakkanai: the coast in forty seconds",
    look: "About 560 km along the Sea of Okhotsk in 40 seconds: low and slow round Cape Shiretoko, Abashiri and Cape Soya, high and fast between them, and to rest before Wakkanai. The other tours are compiled ahead of time; this one is a plan, compiled here when it is chosen.",
    view: NEMURO, tour: nemuroWakkanai, line: "coast", attribution: COAST_CREDIT,
  },
  {
    id: "nagasaki-shipyards", group: "Nagasaki shipyards", name: "Nagasaki shipyards: Fukahori to Sasebo",
    look: "Thirteen shipyards up the coast of Nagasaki Prefecture in about sixteen minutes: an orbit at every yard, a signature move at the majors, and fast high legs between them, from Fukahori in the south to the Tategami dock at Sasebo. The speed is in the legs, the looking is in the yards.",
    view: NAGASAKI, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/nagasaki-shipyards/2026-12-12.1/shots.json", attribution: OPEN_NAGASAKI_CREDIT,
  },
  {
    id: "unzen", group: "Nagasaki", name: "Unzen: from the Ariake Sea to Heisei-shinzan",
    look: "Six minutes up Unzen, the volcano of the 1990 to 1995 eruption: in from the Ariake Sea, up the Mizunashi river (the way the pyroclastic flows came down), once round the Heisei-shinzan lava dome, and over Fugen-dake and Nita pass to Unzen Onsen. Slow on purpose, and with no captions.",
    view: ARIAKE, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/unzen/2026-12-17.1/shots.json",
  },
  {
    id: "nagasaki-all", group: "Nagasaki", name: "All of Nagasaki: eleven places, from far above",
    look: "The whole prefecture in eighteen minutes, 6 to 10 km up: eleven places (Tsushima, Iki, Hirado, Sasebo, Nagasaki, Unzen, the Goto islands and others), each looked round for about half a minute with its name on screen, and fast flights over the sea between them. The map here is a plain basemap; the same tour plays over the splat tileset at dwg7.github.io/dorayaki.",
    view: NAGASAKI_ALL, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/nagasaki-all/2026-12-19.1/shots.json",
  },
  {
    id: "push-in", group: "Shot recipes: Tokyo Station", name: "Push-in",
    look: "A wide hold shows where the station is among its surroundings; one dolly brings the camera along its view axis to fill the screen with it; a hold lets the viewer read it. The bearing and the pitch do not change: only the distance does. The station's footprint (about 320 x 80 m, the Marunouchi side) and the street's course are approximate, for trying the camera, not a survey.",
    view: TOKYO_STATION, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/push-in/2026-12-09.1/shots.json",
  },
  {
    id: "orbit", group: "Shot recipes: Tokyo Station", name: "Orbit",
    look: "A hold shows the station, then the camera goes a quarter of the way round it. The look-at point, the distance and the pitch stay; only the bearing turns, so the station's sides show one after the other. The station's footprint (about 320 x 80 m, the Marunouchi side) and the street's course are approximate, for trying the camera, not a survey.",
    view: TOKYO_STATION, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/orbit/2026-12-09.1/shots.json",
  },
  {
    id: "tracking", group: "Shot recipes: Tokyo Station", name: "Tracking",
    look: "The gaze runs the Chuo Line's viaduct from Kanda to Tokyo Station, first point to last, the camera behind it on the same track, at a speed asked for. The line is the subject. The course is examples/data/chuo-line-kanda-tokyo.geojson: the track traced from OpenStreetMap (c) OpenStreetMap contributors, ODbL, kept to 6 points, about 1.2 km. It is for trying the camera, not a survey.",
    view: TOKYO_STATION, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/tracking/2026-12-09.1/shots.json", attribution: OSM_CREDIT,
  },
  {
    id: "orbit-360", group: "Shot recipes: Tokyo Station", name: "Orbit, once round",
    look: "A hold, then once all the way round the station and back to where the camera began. The look-at point, the distance and the pitch stay; only the bearing turns. The orbit's fill equals the hold's, which keeps the distance for a full turn (the quarter-turn orbit needs a larger one). The station's footprint (about 320 x 80 m, the Marunouchi side) is approximate, for trying the camera, not a survey.",
    view: TOKYO_STATION, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/orbit-360/2026-12-09.1/shots.json",
  },
  {
    id: "pull-back", group: "Shot recipes: Tokyo Station", name: "Pull back",
    look: "A hold close on the station, then the camera backs straight away from it along its view axis until the city around it shows. Only the distance changes: the look-at point, the bearing and the pitch stay. A dolly out, where pull-away is a crane up. The station's footprint (about 320 x 80 m, the Marunouchi side) is approximate, for trying the camera, not a survey.",
    view: TOKYO_STATION, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/pull-back/2026-12-09.1/shots.json",
  },
  {
    id: "pull-away", group: "Shot recipes: Tokyo Station", name: "Pull-away",
    look: "A close hold on the station, then the camera rises above it until the surroundings show, the look-at point kept, and rests there. The rise is a crane, not a dolly: the height changes, the bearing does not. A hold after the crane would go back to the close framing (a hold frames by fill, not by height), so the tour ends on the crane. The station's footprint (about 320 x 80 m, the Marunouchi side) and the street's course are approximate, for trying the camera, not a survey.",
    view: TOKYO_STATION, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/pull-away/2026-12-09.1/shots.json",
  },
  {
    id: "dive", group: "Shot recipes: Tokyo Station", name: "Dive",
    look: "A hold high above the station, then the camera sinks toward the street: the height falls, the look-at point and the bearing stay, and the view tips toward the horizon. It ends low enough to feel the descent, and short of the horizon (the page's map cannot pitch past 85 degrees). The station's footprint (about 320 x 80 m, the Marunouchi side) is approximate, for trying the camera, not a survey.",
    view: TOKYO_STATION, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/dive/2026-12-09.1/shots.json",
  },
  {
    id: "spiral-in", group: "Shot recipes: Tokyo Station", name: "Spiral in",
    look: "A wide hold, then half a turn round the station while closing in at one height: the bearing turns, the distance falls, the view tips toward straight down. The orbit's own fill is larger than the hold's, which is what makes it close in. The station's footprint (about 320 x 80 m, the Marunouchi side) is approximate, for trying the camera, not a survey.",
    view: TOKYO_STATION, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/spiral-in/2026-12-09.1/shots.json",
  },
  {
    id: "tilt-reveal", group: "Shot recipes: Tokyo Station", name: "Tilt reveal",
    look: "The camera stands 1000 m over the station and does not move: it looks straight down at first, then tilts up until it looks out toward the horizon, and the city opens out. Two eyes at one place, differing in the pitch only. The station's footprint (about 320 x 80 m, the Marunouchi side) is approximate, for trying the camera, not a survey.",
    view: TOKYO_STATION, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/tilt-reveal/2026-12-09.1/shots.json",
  },
  {
    id: "panorama", group: "Shot recipes: Tokyo Station", name: "Panorama",
    look: "The camera stands 1000 m over the station and does not move: it turns a quarter of the way round, north to east, at one pitch. Two eyes at one place, differing in the bearing only. The station's footprint (about 320 x 80 m, the Marunouchi side) is approximate, for trying the camera, not a survey.",
    view: TOKYO_STATION, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/panorama/2026-12-09.1/shots.json",
  },
  {
    id: "fly-over", group: "Shot recipes: Tokyo Station", name: "Fly-over",
    look: "Round Tokyo Station by a quarter, then across to Nijubashi, the bridge before the Imperial Palace, along Gyoko-dori, over the ground at no less than 100 m, and a quarter of the way round it. The travel joins the two orbits: it leaves the first where it ends and arrives at the second where it begins. Nijubashi's footprint (about 120 x 110 m) is approximate too. The station's footprint (about 320 x 80 m, the Marunouchi side) is approximate, for trying the camera, not a survey.",
    view: TOKYO_STATION, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/fly-over/2026-12-09.1/shots.json",
  },
  {
    id: "muroran-framed", group: "Muroran", name: "Muroran: along the coast, framed",
    look: "From the steelworks along the waterfront and through the town toward Cape Chikyu. The camera stops at each place and frames it.",
    view: MURORAN, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/muroran-framed/2026-12-09.1/shots.json",
  },
  {
    id: "muroran-scenic", group: "Muroran", name: "Muroran: along the coast",
    look: "The same coast in one framing, without the stops.",
    view: MURORAN, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/muroran-scenic/2026-12-09.1/shots.json",
  },
  {
    id: "muroran-cityhall", group: "Muroran", name: "Muroran City Hall",
    look: "City Hall from the street: its roof and its plaza, seen by eyes at street level.",
    view: MURORAN, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/muroran-cityhall/2026-12-09.1/shots.json",
  },
];

const q = new URLSearchParams(location.search);
const style = q.get("basemap") ?? "https://stars.optgeo.org/style/bvmap-koicha-nightsky";

const terrain = q.get("terrain") ?? "https://stars.optgeo.org/mapterhorn-japan-bridge/{z}/{x}/{y}";

// A small screen, where the text is folded and the tour's control is a strip
// along the bottom: the same question as index.html's media query.
const PHONE = matchMedia("(max-width: 640px), (max-height: 480px)");

const map = new Map({
  container: "map",
  style,
  center: AKIHABARA.center, zoom: AKIHABARA.zoom, pitch: AKIHABARA.pitch,
  maxPitch: 85,
  attributionControl: false,
});
map.addControl(new NavigationControl({ visualizePitch: true }));
// The tiles' tachometer: the map's own control, not a tour's — it stays
// while tours come and go, and says whether waiting will improve the picture.
// Light, as MapLibre's buttons above it are whatever the system's theme.
map.addControl(new TileTachometerControl({ theme: "light" }), "top-right");

// A press on the tachometer or on the credits is reading, not taking the
// camera: the tour plays on.
const isReading = (event) => event.target instanceof Element && event.target.closest(".tile-tachometer, .maplibregl-ctrl-attrib") !== null;

const panel = document.getElementById("panel");
const more = document.getElementById("more");
more.addEventListener("click", () => {
  const folded = panel.classList.toggle("folded");
  more.setAttribute("aria-expanded", String(!folded));
});

const pick = document.getElementById("pick");
const look = document.getElementById("look");
const stats = document.getElementById("stats");
const note = document.getElementById("note");

for (const group of [...new Set(TOURS.map((t) => t.group))]) {
  const optgroup = document.createElement("optgroup");
  optgroup.label = group;
  for (const t of TOURS.filter((t) => t.group === group)) optgroup.appendChild(new Option(t.name, t.id));
  pick.appendChild(optgroup);
}

let tour = null;
let chosen = null;
let credit = null;
let creditTimer;

// The basemap's own credit stays; a tour drawn from open data adds the data's
// credit (the tracking recipe: OpenStreetMap), and only while it is chosen.
// On a small screen it is open for six seconds, then folds into its button, as
// MapLibre folds it when the map is dragged; a tour drags nothing.
function setCredit(def) {
  clearTimeout(creditTimer);
  if (credit) map.removeControl(credit);
  credit = new AttributionControl({ ...(def.attribution ? { customAttribution: def.attribution } : {}), ...(PHONE.matches ? { compact: true } : {}) });
  map.addControl(credit, "bottom-right");
  if (PHONE.matches) creditTimer = setTimeout(() => document.querySelector(".maplibregl-ctrl-attrib.maplibregl-compact")?.classList.remove("maplibregl-compact-show"), 6000);
}

const corner = () => (PHONE.matches ? "bottom-left" : "top-right");
PHONE.addEventListener("change", () => {
  if (chosen) setCredit(chosen);
  if (!tour) return; // one still loading is put right when it arrives
  map.removeControl(tour.control);
  map.addControl(tour.control, corner());
});

function showNote(text, isError) {
  note.textContent = text;
  note.hidden = !text;
  note.classList.toggle("error", isError);
  panel.classList.toggle("warned", !!text && !isError);
  more.title = panel.classList.contains("warned") ? "About this tour, with a warning" : "About this tour";
  more.setAttribute("aria-label", more.title);
}

function showStats(def) {
  const parts = [];
  if (tour.compiled) {
    parts.push(`${tour.compiled.duration.toFixed(1)} s`);
    try {
      const check = tour.compiled.check();
      const notChecked = check.notChecked ?? [];
      parts.push(notChecked.length ? `checked before playing; not checked: ${notChecked.join(", ")}` : "checked before playing; all checks ran");
      if (check.turning?.length) parts.push(`${check.turning.length} turn(s) over the comfort limit`);
    } catch {
      parts.push("checked before playing");
    }
    if (tour.terrain?.unverified) parts.push(`${tour.terrain.unverified} height(s) the terrain could not vouch for`);
  } else {
    parts.push(`${tour.script.shots.length} shot${tour.script.shots.length === 1 ? "" : "s"}, checked when compiled`);
  }
  stats.textContent = parts.join(" · ");
  showNote(tour.warnings.join(" / "), false);
  look.textContent = def.look ?? def.tour?.intent ?? "";
}

// A shot's caption (a beat's `caption` in a plan): the page's to show; the
// player only hands it over. One line over the map, empty when a shot has none.
const caption = document.getElementById("caption");
function showCaption(text) {
  caption.textContent = text ?? "";
  caption.hidden = !text;
}

// Where the server has no elevation tile there is only sea: one pixel at 0 m.
async function loadElevation(url) {
  const response = await fetch(url);
  if (response.status !== 404 && response.status !== 204) {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.arrayBuffer();
  }
  const sea = new OffscreenCanvas(1, 1), g = sea.getContext("2d");
  g.fillStyle = "rgb(128, 0, 0)"; // 0 m in Terrarium
  g.fillRect(0, 0, 1, 1);
  return (await sea.convertToBlob({ type: "image/png" })).arrayBuffer();
}

// A plan compiled here needs the ground under its whole line before the map
// has loaded it, and on a tall screen a wider view: at least 26 degrees across.
async function forPlan(def) {
  if (!def.line) return {};
  const { ground, missing } = await coarseGround(def.tour.lines[def.line].path, { tiles: terrain, load: loadElevation, minzoom: 8, maxzoom: 8, margin_m: 12000 });
  if (missing.length) throw new Error(`${missing.length} elevation tile(s) along the way could not be read`);
  const { clientWidth, clientHeight } = map.getCanvas();
  const fov = (Math.atan(Math.tan((13 * Math.PI) / 180) * (clientHeight / clientWidth)) * 360) / Math.PI;
  return { groundAt: ground, ...(fov > 36.87 ? { fov_deg: Math.min(56, fov) } : {}) };
}

let loadSeq = 0;

async function load(def, play) {
  const seq = ++loadSeq;
  tour?.remove();
  tour = null;
  // The control of a tour that failed, or of one still loading: two strips would not fit.
  for (const left of document.querySelectorAll("#map .maplibregl-ctrl[data-shot-control]")) left.remove();
  chosen = def;
  showCaption(undefined);
  setCredit(def);
  map.jumpTo({ center: def.view.center, zoom: def.view.zoom, pitch: def.view.pitch, bearing: 0 });
  // A tour kept in its own file is fetched now, which can take a while: say
  // so in the panel while it comes down, and say plainly if it never arrives.
  look.textContent = def.look ?? "";
  stats.textContent = def.url ? "Loading the tour file…" : def.line ? "Loading the ground along the way…" : "";
  showNote("", false);
  panel.classList.add("busy");
  const placed = corner();
  let attached;
  try {
    const { groundAt, fov_deg } = await forPlan(def);
    if (seq !== loadSeq) return;
    attached = await attachTour(map, { ...(def.url ? { url: def.url } : { tour: def.tour }), ...(groundAt ? { groundAt } : {}), path: true, control: placed, play: { ignoreInput: isReading, ...(fov_deg ? { fov_deg } : {}), onShot: (_i, shot) => showCaption(shot.caption), onEnd: () => showCaption(undefined) } });
  } catch (error) {
    if (seq !== loadSeq) return;
    stats.textContent = "";
    panel.classList.remove("busy");
    showNote(`The tour could not be loaded: ${error instanceof Error ? error.message : String(error)}`, true);
    return;
  }
  if (seq !== loadSeq) { attached.remove(); return; }
  tour = attached;
  if (placed !== corner()) { map.removeControl(tour.control); map.addControl(tour.control, corner()); }
  panel.classList.remove("busy");
  showStats(def);
  if (play) tour.play();
  // A plan compiled before its terrain arrived is compiled again once the
  // map is idle, so its heights are the terrain's, not the gaps'.
  if (tour.terrain?.unverified) {
    map.once("idle", async () => {
      if (!tour?.terrain?.unverified) return;
      await tour.recompile();
      showStats(def);
    });
  }
}

pick.addEventListener("change", () => {
  const def = TOURS.find((t) => t.id === pick.value);
  if (def) load(def, true);
});

window.michiyuki = { map, tour: () => tour };

map.on("load", () => {
  // Terrain from Mapterhorn Japan Bridge: the elevation model the radio
  // department shots were compiled over. attachTour reads the ground from
  // the map's terrain.
  map.addSource("mapterhorn", {
    type: "raster-dem",
    tiles: [terrain],
    encoding: "terrarium",
    tileSize: 256,
    maxzoom: 16,
  });
  map.setTerrain({ source: "mapterhorn", exaggeration: 1 });

  const first = TOURS.find((t) => t.id === q.get("tour")) ?? TOURS[0];
  pick.value = first.id;
  load(first, true);
});
