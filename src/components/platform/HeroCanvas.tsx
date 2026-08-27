"use client";

import { useEffect, useRef } from "react";

/**
 * Landing hero-гийн WebGL дэвсгэр (three.js).
 *
 *  · three нь зөвхөн энэ компонент дэлгэцэнд гарахад динамикаар ачаална
 *  · prefers-reduced-motion, WebGL дэмжихгүй үед огт ажиллахгүй — CSS дэвсгэр үлдэнэ
 *  · Харагдахгүй байх болон таб идэвхгүй үед render зогсоно
 */
export default function HeroCanvas({
  className,
  colors,
}: {
  className?: string;
  colors?: { a: string; b: string };
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const colorsRef = useRef(colors);

  useEffect(() => {
    colorsRef.current = colors;
  }, [colors]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const THREE = await import("three");
      if (disposed || !hostRef.current) return;

      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
      } catch {
        return; // WebGL байхгүй — CSS дэвсгэрээр үлдэнэ
      }

      const small = window.matchMedia("(max-width: 768px)").matches;
      const detail = small ? 24 : 64;
      const starCount = small ? 420 : 900;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
      renderer.setSize(host.clientWidth, host.clientHeight, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, host.clientWidth / host.clientHeight, 0.1, 100);
      camera.position.set(0, 0, 6.2);

      /* ------------------------------------------------- Шингэн бөмбөрцөг */

      const uniforms = {
        uTime: { value: 0 },
        uAmp: { value: 0.34 },
        uColorA: { value: new THREE.Color("#7c5cff") },
        uColorB: { value: new THREE.Color("#ff4d8d") },
        uColorC: { value: new THREE.Color("#22d3ee") },
      };

      const blob = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.75, detail),
        new THREE.ShaderMaterial({
          uniforms,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          vertexShader: VERT,
          fragmentShader: FRAG,
        }),
      );
      scene.add(blob);

      /* ------------------------------------------------------- Тоос, оддууд */

      const positions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const r = 2.6 + Math.random() * 5.4;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.6;
        positions[i * 3 + 2] = r * Math.cos(phi);
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const starMat = new THREE.PointsMaterial({
        size: small ? 0.028 : 0.022,
        color: new THREE.Color("#b9a7ff"),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });
      const stars = new THREE.Points(starGeo, starMat);
      scene.add(stars);

      /* --------------------------------- Идэвхтэй загварын өнгө рүү шилжих */

      const wantA = new THREE.Color("#7c5cff");
      const wantB = new THREE.Color("#ff4d8d");
      let lastA = "";
      let lastB = "";

      const syncColors = (delta: number) => {
        const c = colorsRef.current;
        if (c) {
          if (c.a !== lastA) {
            wantA.set(c.a);
            lastA = c.a;
          }
          if (c.b !== lastB) {
            wantB.set(c.b);
            lastB = c.b;
          }
        }
        const k = Math.min(1, delta * 1.6);
        uniforms.uColorA.value.lerp(wantA, k);
        uniforms.uColorB.value.lerp(wantB, k);
      };

      /* ------------------------------------------------------ Хулганы дагалт */

      const target = { x: 0, y: 0 };
      const current = { x: 0, y: 0 };
      const onPointer = (e: PointerEvent) => {
        target.x = (e.clientX / window.innerWidth - 0.5) * 2;
        target.y = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener("pointermove", onPointer, { passive: true });

      /* --------------------------------------------------- Хэмжээ, зогсолт */

      const resize = () => {
        const el = hostRef.current;
        if (!el) return;
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (!w || !h) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      let visible = true;
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      }, { threshold: 0 });
      io.observe(host);

      const onVisibility = () => {
        if (document.hidden) visible = false;
      };
      document.addEventListener("visibilitychange", onVisibility);

      /* ------------------------------------------------------------- Цикл */

      const clock = new THREE.Clock();
      let raf = 0;

      const tick = () => {
        raf = requestAnimationFrame(tick);
        if (!visible || document.hidden) return;

        const delta = clock.getDelta();
        const t = clock.elapsedTime;
        uniforms.uTime.value = t;
        syncColors(delta);

        current.x += (target.x - current.x) * 0.045;
        current.y += (target.y - current.y) * 0.045;

        blob.rotation.y = t * 0.12 + current.x * 0.35;
        blob.rotation.x = Math.sin(t * 0.16) * 0.16 - current.y * 0.22;
        blob.position.y = Math.sin(t * 0.4) * 0.09;

        stars.rotation.y = -t * 0.02 + current.x * 0.12;
        stars.rotation.x = current.y * 0.08;

        camera.position.x = current.x * 0.35;
        camera.position.y = -current.y * 0.25;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
      };
      tick();

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pointermove", onPointer);
        blob.geometry.dispose();
        (blob.material as InstanceType<typeof THREE.ShaderMaterial>).dispose();
        starGeo.dispose();
        starMat.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return <div ref={hostRef} aria-hidden="true" className={className} />;
}

/* ------------------------------------------------------------- Шейдерүүд */

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
vec4 mod289(vec4 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
vec4 permute(vec4 x){ return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`;

const VERT = /* glsl */ `
uniform float uTime;
uniform float uAmp;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;

${NOISE}

void main() {
  vec3 p = position;
  float n1 = snoise(p * 0.85 + vec3(0.0, uTime * 0.14, 0.0));
  float n2 = snoise(p * 2.05 - vec3(uTime * 0.09, 0.0, uTime * 0.05));
  float d = n1 * 0.62 + n2 * 0.26;
  vNoise = d;

  p += normal * d * uAmp;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vView = -mv.xyz;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
precision highp float;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.4);

  float t = clamp(vNoise * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(uColorA, uColorB, t);
  col = mix(col, uColorC, smoothstep(0.72, 1.0, fres) * 0.45);

  float alpha = fres * 0.8 + 0.06;
  gl_FragColor = vec4(col * (0.35 + fres * 1.15), alpha);
}
`;
