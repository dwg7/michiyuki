/**
 * The tour's track in the map, as the rails of a roller coaster (hfu, 2026-12-06: the path to be traveled, and the one traveled, not
 * only a trace left behind): two rails and their ties under the camera's own path, bright ahead and dim behind. A MapLibre custom
 * layer (Web Mercator only; MapLibre and its types are not needed at run time), drawn over everything so that it can always be seen.
 */
import type { CustomLayerInterface, CustomRenderMethodInput } from "maplibre-gl";

import { EARTH_CIRCUMFERENCE_METRES, mercator, type TrackPoint } from "./index.js";

export interface RailOptions {
  /** How far below the camera the rails run, as a share of its height above the look-at point (default 0.5). */
  drop?: number;
}

export interface Rails {
  /** Mercator x, y, z relative to `origin`, and the tour second: four numbers a vertex, triangles. */
  vertices: Float32Array;
  origin: [number, number];
}

/** The rails' geometry. The gauge grows with the camera's height; a jump (a cut) leaves a gap; a camera at rest lays no rail. */
export function railsOf(track: readonly TrackPoint[], options: RailOptions = {}): Rails {
  const drop = options.drop ?? 0.5;
  const first = track[0];
  const origin: [number, number] = first ? mercator(first.lng, first.lat) : [0, 0];
  const out: number[] = [];
  type P = { x: number; y: number; z: number; t: number; unit: number; gauge: number };
  const points: P[] = track.map((p) => {
    const [x, y] = mercator(p.lng, p.lat);
    const above = Math.max(1, p.up - p.look.up);
    return { x: x - origin[0], y: y - origin[1], z: p.up - above * drop, t: p.t, unit: 1 / (EARTH_CIRCUMFERENCE_METRES * Math.cos((p.lat * Math.PI) / 180)), gauge: Math.min(60, Math.max(0.6, above * 0.035)) };
  });
  /** A strip from a to b, `width` metres wide, `side` metres to the right of the way (nx, ny: the unit normal in Mercator axes). */
  const quad = (a: P, b: P, nx: number, ny: number, side: number, width: number): void => {
    const at = (p: P, offset: number): number[] => [p.x + nx * offset * p.gauge * p.unit, p.y + ny * offset * p.gauge * p.unit, p.z * p.unit, p.t];
    const l = side - width / 2, r = side + width / 2;
    out.push(...at(a, l), ...at(a, r), ...at(b, l), ...at(b, l), ...at(a, r), ...at(b, r));
  };
  let last: P | undefined, sinceTie = 0;
  for (const p of points) {
    if (!last) { last = p; continue; }
    const dx = p.x - last.x, dy = p.y - last.y, flat = Math.hypot(dx, dy), metres = flat / p.unit;
    if (metres < p.gauge * 0.25 && Math.abs(p.z - last.z) < p.gauge * 0.25) continue; // too short a piece yet
    const cut = metres / Math.max(1e-3, p.t - last.t) > 2000 && metres > 20 * p.gauge;
    if (!cut && flat > 0) {
      const nx = -dy / flat, ny = dx / flat;
      quad(last, p, nx, ny, -0.5, 0.08);
      quad(last, p, nx, ny, 0.5, 0.08);
      sinceTie += metres;
      if (sinceTie >= p.gauge * 2) {
        sinceTie = 0;
        const ahead = (p.gauge * 0.18 * p.unit) / flat;
        const q: P = { ...p, x: p.x + dx * ahead, y: p.y + dy * ahead };
        quad(p, q, nx, ny, 0, 1.4);
      }
    }
    last = p;
  }
  return { vertices: new Float32Array(out), origin };
}

const VERTEX = `#version 300 es
uniform mat4 matrix; in vec4 vertex; out float second;
void main() { second = vertex.w; gl_Position = matrix * vec4(vertex.xyz, 1.0); }`;
const FRAGMENT = `#version 300 es
precision mediump float; uniform float now; in float second; out vec4 color;
void main() { color = second >= now ? vec4(1.0, 0.55, 0.12, 0.7) : vec4(0.6, 0.58, 0.55, 0.4); }`;

export class TrackLayer implements CustomLayerInterface {
  readonly type = "custom";
  readonly renderingMode = "3d";
  private rails: Rails = { vertices: new Float32Array(0), origin: [0, 0] };
  private now = 0;
  private dirty = true;
  private gl: WebGL2RenderingContext | undefined;
  private program: WebGLProgram | undefined;
  private buffer: WebGLBuffer | undefined;
  private array: WebGLVertexArrayObject | undefined;
  private repaint: () => void = () => {};

  constructor(readonly id = "michiyuki-track") {}

  setTrack(track: readonly TrackPoint[], options?: RailOptions): void { this.rails = railsOf(track, options); this.dirty = true; this.repaint(); }
  /** The tour second the camera is at: what comes before it is drawn as traveled. */
  setTime(t: number): void { this.now = t; this.repaint(); }

  onAdd(map: { triggerRepaint(): void }, context: WebGLRenderingContext | WebGL2RenderingContext): void {
    const gl = context as WebGL2RenderingContext;
    this.gl = gl;
    this.repaint = () => map.triggerRepaint();
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`track layer: ${gl.getProgramInfoLog(program)}`);
    this.program = program;
    this.buffer = gl.createBuffer()!;
    this.array = gl.createVertexArray()!;
    gl.bindVertexArray(this.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    const at = gl.getAttribLocation(program, "vertex");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.dirty = true;
  }

  onRemove(): void {
    const gl = this.gl;
    if (!gl) return;
    gl.deleteProgram(this.program!); gl.deleteBuffer(this.buffer!); gl.deleteVertexArray(this.array!);
    this.gl = undefined;
    this.repaint = () => {};
  }

  render(context: WebGLRenderingContext | WebGL2RenderingContext, input: CustomRenderMethodInput): void {
    const gl = context as WebGL2RenderingContext;
    const { vertices, origin } = this.rails;
    if (!this.program || vertices.length === 0) return;
    // matrix x translation to the origin, in double precision: Mercator's large offsets cancel before the GPU's floats.
    const m = input.defaultProjectionData.mainMatrix;
    const matrix = Float32Array.from({ length: 16 }, (_, i) => (i < 12 ? m[i]! : m[i - 12]! * origin[0] + m[i - 8]! * origin[1] + m[i]!));
    gl.useProgram(this.program);
    gl.bindVertexArray(this.array!);
    if (this.dirty) { gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer!); gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW); this.dirty = false; }
    gl.uniformMatrix4fv(gl.getUniformLocation(this.program, "matrix"), false, matrix);
    gl.uniform1f(gl.getUniformLocation(this.program, "now"), this.now);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 4);
    gl.bindVertexArray(null);
  }
}
