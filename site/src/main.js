// The michiyuki demo site. One page that loads every tour: the page is the
// vessel, the tours are data. It imports michiyuki from this repository's
// src/, so the site always runs the latest development version on main.
import "maplibre-gl/dist/maplibre-gl.css";
import { AttributionControl, Map, NavigationControl, setWorkerUrl } from "maplibre-gl";
import workerCode from "maplibre-gl/dist/maplibre-gl-worker.mjs?raw";
import { attachTour, TileControl } from "../../src/maplibre.ts";

// The whole site is one file, so MapLibre's worker comes from a blob of its
// own code, embedded by the build, not from a second file on the server.
setWorkerUrl(URL.createObjectURL(new Blob([workerCode], { type: "text/javascript" })));

import recipePushIn from "../../examples/plans/recipes/push-in.json";
import recipeOrbit from "../../examples/plans/recipes/orbit.json";
import recipeTracking from "../../examples/plans/recipes/tracking.json";
import recipeOrbit360 from "../../examples/plans/recipes/orbit-360.json";
import recipePullBack from "../../examples/plans/recipes/pull-back.json";
import recipePullAway from "../../examples/plans/recipes/pull-away.json";
import recipeDive from "../../examples/plans/recipes/dive.json";
import recipeSpiralIn from "../../examples/plans/recipes/spiral-in.json";
import recipeTiltReveal from "../../examples/plans/recipes/tilt-reveal.json";
import recipePanorama from "../../examples/plans/recipes/panorama.json";
import recipeFlyOver from "../../examples/plans/recipes/fly-over.json";

const AKIHABARA = { center: [139.772, 35.7], zoom: 15.5, pitch: 55 };
const TOKYO_STATION = { center: [139.7669, 35.6811], zoom: 15, pitch: 50 };
const MURORAN = { center: [140.9737, 42.3152], zoom: 13, pitch: 52 };
const KAWAZU = { center: [138.9405, 34.7915], zoom: 14.5, pitch: 55 };
const CHITOSE = { center: [141.69, 42.78], zoom: 12, pitch: 55 };

const OSM_CREDIT = '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>';

// A tour: a name, one line on what to look for, where the map stands while it
// loads, and the tour itself (a shot script, or a director plan to compile
// here over the map's terrain). A tour too heavy to embed in the page instead
// gives the address of its shot script in its own file (url), and the page
// fetches it when the tour is chosen.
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
    view: CHITOSE, url: "https://dwg7.unopengis.org/michiyuki-tours/tours/new-chitose-haneda/2026-12-09.1/shots.json",
  },
  { id: "push-in", group: "Shot recipes: Tokyo Station", name: "Push-in", view: TOKYO_STATION, tour: recipePushIn },
  { id: "orbit", group: "Shot recipes: Tokyo Station", name: "Orbit", view: TOKYO_STATION, tour: recipeOrbit },
  { id: "tracking", group: "Shot recipes: Tokyo Station", name: "Tracking", view: TOKYO_STATION, tour: recipeTracking, attribution: OSM_CREDIT },
  { id: "orbit-360", group: "Shot recipes: Tokyo Station", name: "Orbit, once round", view: TOKYO_STATION, tour: recipeOrbit360 },
  { id: "pull-back", group: "Shot recipes: Tokyo Station", name: "Pull back", view: TOKYO_STATION, tour: recipePullBack },
  { id: "pull-away", group: "Shot recipes: Tokyo Station", name: "Pull-away", view: TOKYO_STATION, tour: recipePullAway },
  { id: "dive", group: "Shot recipes: Tokyo Station", name: "Dive", view: TOKYO_STATION, tour: recipeDive },
  { id: "spiral-in", group: "Shot recipes: Tokyo Station", name: "Spiral in", view: TOKYO_STATION, tour: recipeSpiralIn },
  { id: "tilt-reveal", group: "Shot recipes: Tokyo Station", name: "Tilt reveal", view: TOKYO_STATION, tour: recipeTiltReveal },
  { id: "panorama", group: "Shot recipes: Tokyo Station", name: "Panorama", view: TOKYO_STATION, tour: recipePanorama },
  { id: "fly-over", group: "Shot recipes: Tokyo Station", name: "Fly-over", view: TOKYO_STATION, tour: recipeFlyOver },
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
map.addControl(new TileControl(), "top-right");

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
let credit = null;

// The basemap's own credit stays; a tour drawn from open data adds the data's
// credit (the tracking recipe: OpenStreetMap), and only while it is chosen.
function setCredit(def) {
  if (credit) map.removeControl(credit);
  credit = new AttributionControl(def.attribution ? { customAttribution: def.attribution } : {});
  map.addControl(credit, "bottom-right");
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
  note.textContent = tour.warnings.join(" / ");
  note.hidden = tour.warnings.length === 0;
  look.textContent = def.look ?? def.tour?.intent ?? "";
}

let loadSeq = 0;

async function load(def, play) {
  const seq = ++loadSeq;
  tour?.remove();
  tour = null;
  setCredit(def);
  map.jumpTo({ center: def.view.center, zoom: def.view.zoom, pitch: def.view.pitch, bearing: 0 });
  // A tour kept in its own file is fetched now, which can take a while: say
  // so in the panel while it comes down, and say plainly if it never arrives.
  look.textContent = def.look ?? "";
  stats.textContent = def.url ? "Loading the tour file…" : "";
  note.hidden = true;
  let attached;
  try {
    attached = await attachTour(map, def.url ? { url: def.url, path: true } : { tour: def.tour, path: true });
  } catch (error) {
    if (seq !== loadSeq) return;
    stats.textContent = "";
    note.textContent = `The tour file could not be loaded: ${error instanceof Error ? error.message : String(error)}`;
    note.hidden = false;
    return;
  }
  if (seq !== loadSeq) { attached.remove(); return; }
  tour = attached;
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
    tiles: [q.get("terrain") ?? "https://stars.optgeo.org/mapterhorn-japan-bridge/{z}/{x}/{y}"],
    encoding: "terrarium",
    tileSize: 256,
    maxzoom: 16,
  });
  map.setTerrain({ source: "mapterhorn", exaggeration: 1 });

  const first = TOURS.find((t) => t.id === q.get("tour")) ?? TOURS[0];
  pick.value = first.id;
  load(first, true);
});
