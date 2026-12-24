// 立体を描く台。expo-gl の上で three.js を動かす。
// 座標は画面と同じにそろえる：x は右へ、y は下へ（three の中では -y）、単位は dp。z は手前が正。
// 文字は three で描かず、立体の位置を画面に写して、その上に普通の文字（Label3D）を重ねる（日本語をそのまま出すため）
import { useEffect, useRef } from 'react';
import { Animated, type StyleProp, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import * as THREE from 'three';

/** 視野角（縦）。小さいほど遠近感が弱く、画面どおりの大きさに近い */
const FOV = 30;

export type Stage = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  w: number;
  h: number;
  /** カメラから z=0 の面までの距離 */
  dist: number;
  /** 止まっている描画をもう一度動かす */
  wake: () => void;
  /** 立体の点を画面の位置へ。s は z=0 の面に対する見かけの大きさ */
  project: (v: THREE.Vector3) => { x: number; y: number; s: number };
  /** 画面の位置（と z）を立体の座標へ */
  at: (x: number, y: number, z?: number) => THREE.Vector3;
};
/** 1フレームぶん動かす。続けて動かすなら true */
export type Frame = (t: number, dt: number) => boolean;

export function Stage3D({ w, h, onReady, style }: { w: number; h: number; onReady: (s: Stage) => Frame; style?: StyleProp<ViewStyle> }) {
  const stop = useRef<() => void>(() => {});
  const ready = useRef(onReady);
  useEffect(() => {
    ready.current = onReady;
  });

  useEffect(() => () => stop.current(), []);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    const bw = gl.drawingBufferWidth;
    const bh = gl.drawingBufferHeight;
    // three が要る canvas の形だけを用意する（本物の描き先は gl）
    const canvas = { width: bw, height: bh, style: {}, clientWidth: w, clientHeight: h, addEventListener: () => {}, removeEventListener: () => {}, getContext: () => gl } as unknown as HTMLCanvasElement;
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl as unknown as WebGL2RenderingContext, antialias: true });
    renderer.setPixelRatio(1);
    renderer.setSize(bw, bh, false);
    renderer.setClearColor(0x000000, 1);

    const dist = h / 2 / Math.tan(((FOV / 2) * Math.PI) / 180);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, w / h, 1, dist * 8);
    camera.position.set(w / 2, -h / 2, dist);
    camera.lookAt(w / 2, -h / 2, 0);

    const v = new THREE.Vector3();
    const stage: Stage = {
      scene,
      camera,
      w,
      h,
      dist,
      wake: () => {},
      project: (p) => {
        v.copy(p).project(camera);
        const d = camera.position.distanceTo(p);
        return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, s: dist / Math.max(1, d) };
      },
      at: (x, y, z = 0) => new THREE.Vector3(x, -y, z),
    };

    let raf = 0;
    let running = false;
    let alive = true;
    let last = Date.now();
    let t = 0;
    const frame = ready.current(stage);
    const tick = () => {
      if (!alive) return;
      const now = Date.now();
      const dt = Math.min(50, now - last);
      last = now;
      t += dt;
      const keep = frame(t, dt);
      renderer.render(scene, camera);
      (gl as { endFrameEXP?: () => void }).endFrameEXP?.();
      if (keep) raf = requestAnimationFrame(tick);
      else running = false;
    };
    stage.wake = () => {
      if (running || !alive) return;
      running = true;
      last = Date.now();
      raf = requestAnimationFrame(tick);
    };
    stop.current = () => {
      alive = false;
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
    stage.wake();
  };

  return <GLView pointerEvents="none" style={[{ width: w, height: h }, style]} onContextCreate={onContextCreate} />;
}

/* ---------- 立体の上に重ねる文字 ---------- */

/** 1つの文字の動き。毎フレーム setValue するだけで、描き直しは起きない */
export type LabelAnim = { x: Animated.Value; y: Animated.Value; s: Animated.Value; sx: Animated.Value; sy: Animated.Value; o: Animated.Value };
export const makeLabelAnim = (): LabelAnim => ({ x: new Animated.Value(-999), y: new Animated.Value(-999), s: new Animated.Value(1), sx: new Animated.Value(1), sy: new Animated.Value(1), o: new Animated.Value(0) });

const BOX = 320;
/** 位置 (x, y) を真ん中にして文字を置く。s で大きさ、sx・sy で横・縦だけの縮み（回転の見せかけ）、o で濃さ */
export function Label3D({ a, text, style }: { a: LabelAnim; text: string; style: StyleProp<TextStyle> }) {
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        st.box,
        {
          opacity: a.o,
          transform: [{ translateX: Animated.subtract(a.x, BOX / 2) }, { translateY: Animated.subtract(a.y, 40) }, { scale: a.s }, { scaleX: a.sx }, { scaleY: a.sy }],
        },
      ]}
    >
      <Animated.Text numberOfLines={1} style={[st.text, style]}>
        {text}
      </Animated.Text>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  box: { position: 'absolute', left: 0, top: 0, width: BOX, height: 80, alignItems: 'center', justifyContent: 'center' },
  text: { textAlign: 'center' },
});

/* ---------- 光る粒と輪（どの画面でも使う） ---------- */

/** 火花：中心から飛び散って消える粒 */
export function sparks(scene: THREE.Scene, at: THREE.Vector3, color: number, n = 26, speed = 260, size = 3) {
  const pos = new Float32Array(n * 3);
  const vel: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    pos.set([at.x, at.y, at.z], i * 3);
    const a = Math.random() * Math.PI * 2;
    const b = (Math.random() - 0.5) * 1.2;
    const sp = speed * (0.4 + Math.random() * 0.8);
    vel.push(new THREE.Vector3(Math.cos(a) * Math.cos(b) * sp, Math.sin(a) * Math.cos(b) * sp, Math.sin(b) * sp));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size, sizeAttenuation: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  let life = 0;
  const LIFE = 620;
  /** 進める。終わったら false */
  return (dt: number) => {
    life += dt;
    const k = life / LIFE;
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) {
      vel[i].multiplyScalar(0.92);
      a.setXYZ(i, a.getX(i) + (vel[i].x * dt) / 1000, a.getY(i) + (vel[i].y * dt) / 1000, a.getZ(i) + (vel[i].z * dt) / 1000);
    }
    a.needsUpdate = true;
    mat.opacity = Math.max(0, 1 - k);
    if (k >= 1) {
      scene.remove(pts);
      geo.dispose();
      mat.dispose();
      return false;
    }
    return true;
  };
}

/** 衝撃の輪：画面の面で広がって消える。sy を小さくすると横長の楕円（床に置いた輪に見える） */
export function shock(scene: THREE.Scene, at: THREE.Vector3, color: number, r = 60, ms = 520, sy = 1) {
  const geo = new THREE.RingGeometry(0.92, 1, 48);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(at);
  scene.add(m);
  let life = 0;
  return (dt: number) => {
    life += dt;
    const k = Math.min(1, life / ms);
    const e = 1 - (1 - k) ** 3;
    const sc = 8 + r * e;
    m.scale.set(sc, sc * sy, 1);
    mat.opacity = 1 - k;
    if (k >= 1) {
      scene.remove(m);
      geo.dispose();
      mat.dispose();
      return false;
    }
    return true;
  };
}

/** 線だけの箱（面は黒で塗って、奥の線を隠す） */
export function wireBox(w: number, h: number, d: number, color: number, fill = true) {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(w, h, d);
  if (fill) g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x000000, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })));
  const mat = new THREE.LineBasicMaterial({ color, transparent: true });
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), mat));
  return { g, mat };
}

export const easeOut = (k: number) => 1 - (1 - k) ** 3;
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
