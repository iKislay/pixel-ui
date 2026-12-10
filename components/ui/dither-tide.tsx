"use client";

import { useEffect, useRef, useSyncExternalStore, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type DitherTideProps = ComponentProps<"div"> & {
  theme?: "auto" | "light" | "dark";
  color?: string;
  paperColor?: string;
  pixelSize?: number;
  density?: number;
  speed?: number;
  scale?: number;
  angle?: number;
  matrix?: 2 | 4 | 8;
  interactive?: boolean;
  warp?: number;
  warpRadius?: number;
  paused?: boolean;
};

const VERTEX = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAGMENT = `
precision mediump float;
uniform vec2 uSize;
uniform float uCell;
uniform float uTime;
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uMouse;
uniform float uBias;
uniform float uScale;
uniform float uAngle;
uniform float uLevel;
uniform float uWarp;
uniform float uRadius;

float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

void main() {
  vec2 cell = floor(gl_FragCoord.xy / uCell);
  vec2 uv = cell * uCell / uSize;
  float aspect = uSize.x / uSize.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  if (uMouse.z > 0.001) {
    vec2 dm = p - vec2(uMouse.x * aspect, uMouse.y);
    p += dm * exp(-dot(dm, dm) / (uRadius * uRadius)) * uWarp * uMouse.z;
  }
  float c = cos(uAngle);
  float s = sin(uAngle);
  p = mat2(c, -s, s, c) * p * uScale;
  float v = uBias
    + 0.20 * sin(dot(p, normalize(vec2(0.55, 1.0))) * 5.2 - uTime * 0.11)
    + 0.12 * sin(dot(p, normalize(vec2(1.0, 0.28))) * 8.4 + uTime * 0.07);
  float threshold = uLevel > 6.0 ? bayer8(cell) : uLevel > 3.0 ? bayer4(cell) : bayer2(cell);
  gl_FragColor = vec4(v > threshold ? uInk : uPaper, 1.0);
}
`;

const THEMES = {
  light: { color: "#1f2de6", paperColor: "#eef0f3" },
  dark: { color: "#4352ff", paperColor: "#0b0d12" },
};

const onThemeChange = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const useDark = (theme: "auto" | "light" | "dark") => {
  const auto = useSyncExternalStore(onThemeChange, () => document.documentElement.classList.contains("dark"), () => false);
  return theme === "auto" ? auto : theme === "dark";
};

const rgb = (value: string, fallback: string) => {
  const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
};
const finite = (value: number, fallback: number, min: number, max = Infinity) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

export function DitherTide({
  theme = "auto",
  color,
  paperColor,
  pixelSize = 2.5,
  density = 0.74,
  speed = 1,
  scale = 1,
  angle = 0,
  matrix = 8,
  interactive = true,
  warp = 0.22,
  warpRadius = 0.3,
  paused = false,
  className,
  style,
  children,
  ...props
}: DitherTideProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = THEMES[useDark(theme) ? "dark" : "light"];
  const ink = color ?? palette.color;
  const paper = paperColor ?? palette.paperColor;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: false });
    if (!host || !canvas || !gl) return;
    const program = gl.createProgram();
    const shaders: WebGLShader[] = [];
    const dispose = () => {
      shaders.forEach((shader) => gl.deleteShader(shader));
      gl.deleteProgram(program);
    };
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return dispose();
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return dispose();
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return dispose();
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const sizeU = uniform("uSize");
    const cellU = uniform("uCell");
    const timeU = uniform("uTime");
    const mouseU = uniform("uMouse");
    gl.uniform3fv(uniform("uInk"), rgb(ink, palette.color));
    gl.uniform3fv(uniform("uPaper"), rgb(paper, palette.paperColor));
    gl.uniform1f(uniform("uBias"), finite(density, 0.74, 0, 1));
    gl.uniform1f(uniform("uScale"), finite(scale, 1, 0.01));
    gl.uniform1f(uniform("uAngle"), (finite(angle, 0, -360, 360) * Math.PI) / 180);
    gl.uniform1f(uniform("uLevel"), matrix);
    gl.uniform1f(uniform("uWarp"), finite(warp, 0.22, 0, 2));
    gl.uniform1f(uniform("uRadius"), finite(warpRadius, 0.3, 0.01));
    const cellSize = finite(pixelSize, 2.5, 1);
    const rate = finite(speed, 1, 0);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
    const mouse = { x: 0.5, y: 0.5, strength: 0 };
    const target = { x: 0.5, y: 0.5, strength: 0 };
    let elapsed = 0;
    let visible = false;
    let frame = 0;
    let previous = 0;

    const draw = () => {
      gl.uniform1f(timeU, elapsed);
      gl.uniform3f(mouseU, mouse.x, mouse.y, mouse.strength);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const tick = (now: number) => {
      const dt = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      elapsed += dt * rate;
      const follow = 1 - Math.exp(-dt / 0.15);
      const fade = 1 - Math.exp(-dt / (target.strength ? 0.13 : 0.2));
      mouse.x += (target.x - mouse.x) * follow;
      mouse.y += (target.y - mouse.y) * follow;
      mouse.strength += (target.strength - mouse.strength) * fade;
      draw();
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      draw();
      if (!paused && visible && !document.hidden && !motion.matches) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    const move = (event: PointerEvent) => {
      if (!interactive || motion.matches || !finePointer.matches || event.pointerType === "touch") return;
      const rect = host.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = 1 - (event.clientY - rect.top) / rect.height;
      const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
      target.strength = inside ? 1 : 0;
      if (inside) Object.assign(target, { x, y });
    };
    const resetPointer = () => {
      mouse.strength = target.strength = 0;
      update();
    };
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(host.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(host.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(sizeU, canvas.width, canvas.height);
      gl.uniform1f(cellU, cellSize * dpr);
      draw();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(host);
    resize();
    canvas.style.opacity = "1";
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    io.observe(host);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", resetPointer);
    document.addEventListener("visibilitychange", resetPointer);
    motion.addEventListener("change", resetPointer);
    finePointer.addEventListener("change", resetPointer);
    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", resetPointer);
      document.removeEventListener("visibilitychange", resetPointer);
      motion.removeEventListener("change", resetPointer);
      finePointer.removeEventListener("change", resetPointer);
      gl.deleteBuffer(buffer);
      dispose();
    };
  }, [ink, paper, palette, pixelSize, density, speed, scale, angle, matrix, interactive, warp, warpRadius, paused]);

  return (
    <div
      ref={hostRef}
      data-slot="dither-tide"
      className={cn("relative isolate size-full overflow-hidden", className)}
      style={{ backgroundColor: paper, ...style }}
      {...props}
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full opacity-0 transition-opacity duration-900 ease-out motion-reduce:transition-none"
      />
      {children && <div className="relative z-10 size-full">{children}</div>}
    </div>
  );
}
