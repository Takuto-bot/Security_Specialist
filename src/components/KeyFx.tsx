// 問題の画面の立体：答えの欄に、答えの文字数ぶんの「キー」が並ぶ。
// 候補を押すと、その文字がキーになって光の尾を引きながら飛び、欄にはまる（はまる所で光の輪と火花）。
// 正解はキーが左から順に一回転してシアンに変わり、光の帯が走る。まちがいは赤いキーが乱れて、線がばらばらに砕ける。
// 次の問題へ進む前に、キーは光の粒にほどけて記録の点へ吸いこまれる。
// 立体は画面の後ろ（KeyStage）、文字は画面の前（KeyLabels）に描き、位置は毎フレームそろえる
import { useSyncExternalStore } from 'react';
import { useWindowDimensions, View } from 'react-native';
import * as THREE from 'three';
import { C } from '../theme';
import { Label3D, type LabelAnim, makeLabelAnim, type Frame, type Stage, Stage3D, clamp01, easeInOut, easeOut, shock, sparks, wireBox } from './Stage3D';

const ACC = 0x2fd4f0;
const RED = 0xff453a;
const GHOST = 0x3a3a3c;
const FILLED = 0x3d8794;
/** キーを少し倒して、上の面が見えるようにする */
const TILT = -0.32;
const DEPTH = 18;
const MAX = 14;
const FLY_MS = 240;
const FLIP_MS = 440;

export type KeyLayout = { n: number; xs: number[]; y: number; kw: number; kh: number };

type Slot = {
  g: THREE.Group;
  edges: THREE.LineSegments;
  mat: THREE.LineBasicMaterial;
  fillMat: THREE.MeshBasicMaterial;
  x: number;
  y: number;
  state: 'ghost' | 'filled' | 'right' | 'bad';
  born: number;
  press?: number;
  flip?: number;
  flash?: number;
  glitch?: number;
  gone?: boolean;
  fade?: number;
};

/** キーの形：線の箱と、前の面の内側にもう一回り小さい枠（キーの縁のつもり） */
function buildCap(w: number, h: number, color: number) {
  const { g, mat } = wireBox(w, h, DEPTH, color, true);
  const edges = g.children[1] as THREE.LineSegments;
  const ix = w / 2 - 5;
  const iy = h / 2 - 4;
  const z = DEPTH / 2 + 0.6;
  const inner = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-ix, -iy, z), new THREE.Vector3(ix, -iy, z), new THREE.Vector3(ix, iy, z), new THREE.Vector3(-ix, iy, z)]), mat);
  g.add(inner);
  const fillMat = new THREE.MeshBasicMaterial({ color: 0x0f3e47, transparent: true, opacity: 0, depthWrite: false });
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(w - 2, h - 2), fillMat);
  fill.position.z = DEPTH / 2 + 0.3;
  g.add(fill);
  g.rotation.x = TILT;
  return { g, edges, mat, fillMat };
}

function dispose(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    m.geometry?.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((y) => y.dispose());
    else mat?.dispose();
  });
}

const bez = (out: THREE.Vector3, a: THREE.Vector3, c: THREE.Vector3, b: THREE.Vector3, e: number) =>
  out.set((1 - e) ** 2 * a.x + 2 * (1 - e) * e * c.x + e * e * b.x, (1 - e) ** 2 * a.y + 2 * (1 - e) * e * c.y + e * e * b.y, (1 - e) ** 2 * a.z + 2 * (1 - e) * e * c.z + e * e * b.z);

/** 画面の後ろの立体と、前の文字の両方を動かす係。画面ごとに1つ作る */
export class KeyFx {
  st?: Stage;
  still = false;
  cursor = -1;
  now = 0;
  layout?: KeyLayout;
  slots: Slot[] = [];
  fx: ((dt: number) => boolean)[] = [];
  labels: LabelAnim[] = Array.from({ length: MAX }, makeLabelAnim);
  fly: { a: LabelAnim; ch: string; color: string; size: number } = { a: makeLabelAnim(), ch: '', color: C.ink, size: 30 };
  private last: number[][] = Array.from({ length: MAX + 1 }, () => [0, 0, 0, 0, 0]);
  private subs = new Set<() => void>();
  private ver = 0;
  subscribe = (f: () => void) => {
    this.subs.add(f);
    return () => {
      this.subs.delete(f);
    };
  };
  version = () => this.ver;
  private emit() {
    this.ver++;
    this.subs.forEach((f) => f());
  }
  private ms(v: number) {
    return this.still ? 1 : v;
  }
  private wake() {
    this.st?.wake();
  }

  /* ---------- 奥から流れてくる光の筋（進んでいる感じ） ---------- */
  private tunnel?: { pos: Float32Array; geo: THREE.BufferGeometry; mat: THREE.LineBasicMaterial; seeds: { x: number; y: number; z: number }[] };
  private speed = 0;

  /** 画面の端のほうに、奥から手前へ流れる筋を並べる（真ん中の文字にはかからない） */
  private buildTunnel(st: Stage) {
    const N = 150;
    const seeds = Array.from({ length: N }, () => {
      const a = Math.random() * Math.PI * 2;
      const r = 0.62 + Math.random() * 0.9;
      return { x: st.w / 2 + Math.cos(a) * r * st.w * 0.75, y: -st.h / 2 + Math.sin(a) * r * st.h * 0.6, z: -3200 + Math.random() * (3200 + st.dist * 0.6) };
    });
    const pos = new Float32Array(N * 6);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0x2fd4f0, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false });
    const lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false;
    lines.renderOrder = -1;
    st.scene.add(lines);
    this.tunnel = { pos, geo, mat, seeds };
  }

  /** ぐっと前へ進む（候補を選んだとき・新しい問題のとき）。強さは 0〜1 */
  boost(power = 1) {
    if (this.still) return;
    this.speed = Math.max(this.speed, power);
    this.wake();
  }

  /** 動きを減らす設定と、脈打つ枠の番号（-1 でなし） */
  configure(still: boolean, cursor: number) {
    this.still = still;
    this.cursor = cursor;
    this.wake();
  }

  attach = (st: Stage): Frame => {
    this.st = st;
    this.st.scene.add(st.camera);
    this.buildTunnel(st);
    if (this.layout) this.setup(this.layout);
    return (t, dt) => this.frame(t, dt);
  };

  /** 新しい問題：キーの枠が手前から飛んできて並ぶ */
  setup(L: KeyLayout) {
    this.layout = L;
    const st = this.st;
    if (!st) return;
    this.slots.forEach((s) => {
      st.scene.remove(s.g);
      dispose(s.g);
    });
    this.slots = L.xs.map((x, i) => {
      const { g, edges, mat, fillMat } = buildCap(L.kw - 6, L.kh, GHOST);
      st.scene.add(g);
      return { g, edges, mat, fillMat, x, y: L.y, state: 'ghost' as const, born: this.now + this.ms(i * 45) };
    });
    this.labels.forEach((a) => a.o.setValue(0));
    this.last.forEach((v) => (v[4] = -1));
    // 並んだ後、光の筋が左から右へ走る
    if (!this.still) this.beam(this.ms(L.n * 45 + 260), 0x2fd4f0, 0.6);
    this.wake();
  }

  /** 押した所に小さな光の輪 */
  pulse(x: number, y: number, ok = true) {
    const st = this.st;
    if (!st || this.still) return;
    this.fx.push(shock(st.scene, st.at(x, y, 0), ok ? ACC : RED, 34, 320));
    this.wake();
  }

  /** 候補の文字がキーになって (x, y) から欄の slot へ飛ぶ。着いたら onLand */
  shoot(x: number, y: number, slot: number, ok: boolean, ch: string, size: number, onLand: () => void) {
    const st = this.st;
    const L = this.layout;
    const s = this.slots[slot];
    if (!st || !L || !s) return onLand();
    const color = ok ? ACC : RED;
    const from = st.at(x, y, 0);
    const to = st.at(s.x, s.y, 0);
    const ctrl = from.clone().lerp(to, 0.5);
    ctrl.y += 140;
    ctrl.z += 280;
    const cap = buildCap(L.kw - 6, L.kh, color);
    cap.fillMat.color.setHex(ok ? 0x0f3e47 : 0x4a1210);
    cap.fillMat.opacity = 0.7;
    st.scene.add(cap.g);
    // 光の尾：最近の位置をつないだ線。古いほど暗い（足し算で描くので、黒は見えない）
    const N = 16;
    const hist: THREE.Vector3[] = Array.from({ length: N }, () => from.clone());
    const tPos = new Float32Array(N * 3);
    const tCol = new Float32Array(N * 3);
    const c0 = new THREE.Color(color);
    for (let i = 0; i < N; i++) tCol.set([c0.r * (1 - i / N), c0.g * (1 - i / N), c0.b * (1 - i / N)], i * 3);
    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
    tGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
    const trail = new THREE.Line(tGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    trail.frustumCulled = false;
    st.scene.add(trail);

    this.fly.ch = ch;
    this.fly.color = ok ? C.acc : C.bad;
    this.fly.size = size;
    this.emit();
    const t0 = this.now;
    const p = new THREE.Vector3();
    let landed = -1;
    this.fx.push(() => {
      const k = clamp01((this.now - t0) / this.ms(FLY_MS));
      const e = easeInOut(k);
      bez(p, from, ctrl, to, e);
      cap.g.position.copy(p);
      const spin = (1 - e) * Math.PI * 2;
      cap.g.rotation.x = TILT + spin;
      cap.g.scale.setScalar(0.6 + 0.4 * e);
      hist.unshift(p.clone());
      hist.pop();
      hist.forEach((q, i) => tPos.set([q.x, q.y, q.z], i * 3));
      tGeo.attributes.position.needsUpdate = true;
      const sp = st.project(p);
      this.set(MAX, sp.x, sp.y, sp.s * cap.g.scale.x, Math.abs(Math.cos(spin)), 1, this.fly.a);
      if (k >= 1 && landed < 0) {
        landed = this.now;
        st.scene.remove(cap.g);
        dispose(cap.g);
        s.state = ok ? 'filled' : 'bad';
        s.press = this.now;
        this.fx.push(shock(st.scene, to, color, L.kw * 0.9, 420), sparks(st.scene, to, color, 20, 240, 2.5));
        onLand();
      }
      // 着いてから少しの間、飛んできた文字を残す（欄の文字が出るまでのすき間を埋める）
      if (landed >= 0) {
        const q = clamp01((this.now - landed) / 90);
        trailFade(q);
        if (q >= 1) {
          st.scene.remove(trail);
          dispose(trail);
          this.set(MAX, -999, -999, 1, 1, 0, this.fly.a);
          this.fly.ch = '';
          this.emit();
          return false;
        }
      }
      return true;
    });
    const trailFade = (q: number) => ((trail.material as THREE.LineBasicMaterial).opacity = 1 - q);
    this.wake();
  }

  /** 正解：キーが左から順に一回転してシアンに変わり、最後に光の帯が走る */
  right() {
    const st = this.st;
    const L = this.layout;
    if (!st || !L) return;
    this.slots.forEach((s, i) => (s.flip = this.now + this.ms(i * 60)));
    const end = this.ms((this.slots.length - 1) * 60 + FLIP_MS);
    const t0 = this.now;
    this.fx.push(() => {
      if (this.now - t0 < end) return true;
      const mid = st.at((L.xs[0] + L.xs[L.n - 1]) / 2, L.y, 0);
      this.fx.push(shock(st.scene, mid, ACC, (L.n * L.kw) / 2 + 30, 620, 0.22), shock(st.scene, mid, 0xffffff, (L.n * L.kw) / 2, 380, 0.14));
      this.beam(0, 0xffffff, 1);
      return false;
    });
    this.wake();
  }

  /** まちがい：赤いキーが乱れて、線がばらばらに砕ける。ほかの枠も一度だけ赤く光る。画面に赤い走査線が走る */
  wrong(slot: number) {
    const st = this.st;
    const s = this.slots[slot];
    if (!st || !s) return;
    s.glitch = this.now;
    this.slots.forEach((o) => o !== s && (o.flash = this.now));
    this.bars();
    const t0 = this.now;
    this.fx.push(() => {
      if (this.now - t0 < this.ms(300)) return true;
      this.shatter(s);
      return false;
    });
    this.wake();
  }

  /** 次の問題へ進む前：キーが光の粒にほどけて、(x, y)（記録の点）へ吸いこまれる */
  dissolve(x: number, y: number) {
    const st = this.st;
    if (!st || this.still) {
      this.slots.forEach((s) => (s.fade = this.now));
      return;
    }
    const to = st.at(x, y, 0);
    const pts: { p: THREE.Vector3; c: THREE.Color; d: number }[] = [];
    const v = new THREE.Vector3();
    this.slots.forEach((s, i) => {
      if (s.gone) return;
      s.g.updateMatrixWorld();
      const a = s.edges.geometry.attributes.position as THREE.BufferAttribute;
      const col = new THREE.Color(s.state === 'right' ? ACC : s.state === 'bad' ? RED : s.state === 'filled' ? FILLED : 0x48484a);
      for (let j = 0; j < a.count; j++) pts.push({ p: v.fromBufferAttribute(a, j).applyMatrix4(s.g.matrixWorld).clone(), c: col, d: i * 18 + Math.random() * 60 });
      st.scene.remove(s.g);
      s.gone = true;
      s.fade = this.now;
    });
    const n = pts.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    pts.forEach((q, i) => col.set([q.c.r, q.c.g, q.c.b], i * 3));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const cloud = new THREE.Points(geo, mat);
    cloud.frustumCulled = false;
    st.scene.add(cloud);
    const t0 = this.now;
    const DUR = 380;
    this.fx.push(() => {
      let all = true;
      pts.forEach((q, i) => {
        const k = clamp01((this.now - t0 - q.d) / DUR);
        if (k < 1) all = false;
        const e = k * k;
        // まっすぐではなく、少しふくらんでから吸いこまれる
        const bulge = Math.sin(k * Math.PI) * 40;
        pos.set([q.p.x + (to.x - q.p.x) * e - bulge * 0.3, q.p.y + (to.y - q.p.y) * e + bulge, q.p.z + (to.z - q.p.z) * e], i * 3);
      });
      geo.attributes.position.needsUpdate = true;
      if (all) {
        st.scene.remove(cloud);
        dispose(cloud);
        return false;
      }
      return true;
    });
    this.wake();
  }

  /** 10問おわり：キーがはじけて、画面が一瞬シアンに光る */
  finish() {
    const st = this.st;
    if (!st || this.still) return;
    this.slots.forEach((s) => {
      if (s.gone) return;
      this.fx.push(sparks(st.scene, st.at(s.x, s.y, 0), ACC, 24, 420, 3));
      st.scene.remove(s.g);
      s.gone = true;
      s.fade = this.now;
    });
    const mat = new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
    const flash = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat);
    flash.position.z = -20;
    flash.renderOrder = 10;
    st.camera.add(flash);
    const t0 = this.now;
    this.fx.push(() => {
      const k = clamp01((this.now - t0) / 420);
      mat.opacity = Math.sin(k * Math.PI) * 0.8;
      if (k >= 1) {
        st.camera.remove(flash);
        dispose(flash);
        return false;
      }
      return true;
    });
    this.wake();
  }

  /** 光の筋がキーの並びを左から右へ走る */
  private beam(delay: number, color: number, power: number) {
    const st = this.st;
    const L = this.layout;
    if (!st || !L) return;
    const h = L.kh + 26;
    const mk = (w: number, o: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
      m.renderOrder = 5;
      st.scene.add(m);
      return { m, o };
    };
    const parts = [mk(3, 1 * power), mk(18, 0.25 * power), mk(54, 0.08 * power)];
    const x1 = L.xs[0] - L.kw / 2 - 10;
    const x2 = L.xs[L.n - 1] + L.kw / 2 + 10;
    const t0 = this.now + delay;
    this.fx.push(() => {
      const k = clamp01((this.now - t0) / 360);
      if (this.now < t0) return true;
      const x = x1 + (x2 - x1) * easeInOut(k);
      const a = Math.sin(k * Math.PI);
      parts.forEach(({ m, o }) => {
        m.position.copy(st.at(x, L.y, DEPTH));
        (m.material as THREE.MeshBasicMaterial).opacity = o * a;
      });
      if (k >= 1) {
        parts.forEach(({ m }) => {
          st.scene.remove(m);
          dispose(m);
        });
        return false;
      }
      return true;
    });
  }

  /** 画面を横切る赤い走査線（乱れ） */
  private bars() {
    const st = this.st;
    if (!st || this.still) return;
    const bars = Array.from({ length: 7 }, () => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(st.w * 1.4, 2 + Math.random() * 12), new THREE.MeshBasicMaterial({ color: Math.random() < 0.75 ? RED : ACC, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
      m.renderOrder = 6;
      st.scene.add(m);
      return { m, y: Math.random() * st.h, dx: (Math.random() - 0.5) * 30 };
    });
    const t0 = this.now;
    this.fx.push(() => {
      const k = clamp01((this.now - t0) / 280);
      bars.forEach((b) => {
        b.m.position.copy(st.at(st.w / 2 + b.dx * Math.random(), b.y + (Math.random() - 0.5) * 6, 30));
        (b.m.material as THREE.MeshBasicMaterial).opacity = Math.random() < 0.6 ? 0.28 * (1 - k) : 0;
      });
      if (k >= 1) {
        bars.forEach((b) => {
          st.scene.remove(b.m);
          dispose(b.m);
        });
        return false;
      }
      return true;
    });
  }

  /** キーの線をばらばらにして飛ばす */
  private shatter(s: Slot) {
    const st = this.st;
    if (!st) return;
    s.g.updateMatrixWorld();
    const a = s.edges.geometry.attributes.position as THREE.BufferAttribute;
    const n = a.count;
    const pos = new Float32Array(n * 3);
    const v = new THREE.Vector3();
    for (let j = 0; j < n; j++) {
      v.fromBufferAttribute(a, j).applyMatrix4(s.g.matrixWorld);
      pos.set([v.x, v.y, v.z], j * 3);
    }
    const center = new THREE.Vector3().setFromMatrixPosition(s.g.matrixWorld);
    const vel: THREE.Vector3[] = [];
    for (let j = 0; j < n; j += 2) {
      const mid = new THREE.Vector3(pos[j * 3] + pos[j * 3 + 3], pos[j * 3 + 1] + pos[j * 3 + 4], pos[j * 3 + 2] + pos[j * 3 + 5]).multiplyScalar(0.5);
      vel.push(mid.sub(center).normalize().multiplyScalar(140 + Math.random() * 220).add(new THREE.Vector3(0, 60 + Math.random() * 120, (Math.random() - 0.3) * 200)));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({ color: RED, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const frag = new THREE.LineSegments(geo, mat);
    frag.frustumCulled = false;
    st.scene.add(frag);
    st.scene.remove(s.g);
    s.gone = true;
    this.fx.push(sparks(st.scene, center, RED, 30, 300, 3), shock(st.scene, center, RED, 70, 460));
    const t0 = this.now;
    this.fx.push((dt) => {
      const k = clamp01((this.now - t0) / 700);
      const sec = dt / 1000;
      for (let j = 0; j < n; j += 2) {
        const vv = vel[j / 2];
        vv.y -= 900 * sec;
        // 線分ごとに少し回しながら飛ばす
        const cx = (pos[j * 3] + pos[j * 3 + 3]) / 2;
        const cy = (pos[j * 3 + 1] + pos[j * 3 + 4]) / 2;
        const rot = 4 * sec * (j % 4 === 0 ? 1 : -1);
        for (const o of [0, 3]) {
          const x = pos[j * 3 + o] - cx;
          const y = pos[j * 3 + 1 + o] - cy;
          pos[j * 3 + o] = cx + x * Math.cos(rot) - y * Math.sin(rot) + vv.x * sec;
          pos[j * 3 + 1 + o] = cy + x * Math.sin(rot) + y * Math.cos(rot) + vv.y * sec;
          pos[j * 3 + 2 + o] += vv.z * sec;
        }
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = 1 - k;
      if (k >= 1) {
        st.scene.remove(frag);
        dispose(frag);
        return false;
      }
      return true;
    });
  }

  /** 文字の位置を変わったときだけ動かす（i は欄の番号、MAX は飛んでいる文字） */
  private set(i: number, x: number, y: number, s: number, sy: number, o: number, a = this.labels[i]) {
    const l = this.last[i];
    if (Math.abs(l[0] - x) > 0.3) a.x.setValue((l[0] = x));
    if (Math.abs(l[1] - y) > 0.3) a.y.setValue((l[1] = y));
    if (Math.abs(l[2] - s) > 0.005) a.s.setValue((l[2] = s));
    if (Math.abs(l[3] - sy) > 0.01) a.sy.setValue((l[3] = sy));
    if (Math.abs(l[4] - o) > 0.01) a.o.setValue((l[4] = o));
  }

  private frame(t: number, dt: number) {
    this.now = t;
    const st = this.st!;
    const c = new THREE.Color();
    this.slots.forEach((s, i) => {
      // 並ぶ：手前から回りながら飛んでくる
      const k = this.still ? 1 : clamp01((t - s.born) / 360);
      const e = easeOut(k);
      let z = (1 - e) * 320;
      let x = s.x;
      let rx = TILT + (1 - e) * 1.2;
      // 文字が入って、キーが押しこまれる
      if (s.press != null) z -= 14 * Math.sin(clamp01((t - s.press) / this.ms(220)) * Math.PI);
      // 正解の一回転
      let sy = 1;
      if (s.flip != null && t >= s.flip) {
        const f = clamp01((t - s.flip) / this.ms(FLIP_MS));
        const ang = easeInOut(f) * Math.PI * 2;
        rx = TILT + ang;
        sy = Math.abs(Math.cos(ang));
        z += Math.sin(f * Math.PI) * 60;
        if (f > 0.5 && s.state !== 'right') {
          s.state = 'right';
          if (!this.still) this.fx.push(sparks(st.scene, st.at(s.x, s.y, 20), ACC, 12, 200, 2.5));
        }
      }
      // まちがいの乱れ：左右にがたつき、色がちらつく
      let glitching = false;
      if (s.glitch != null && !s.gone && t - s.glitch < 300) {
        glitching = true;
        x += (Math.random() - 0.5) * 12;
      }
      s.g.position.copy(st.at(x, s.y, z));
      s.g.rotation.x = rx;

      const base = s.state === 'right' ? ACC : s.state === 'bad' ? RED : s.state === 'filled' ? FILLED : GHOST;
      c.setHex(base);
      if (glitching && Math.random() < 0.4) c.setHex(0xffffff);
      if (s.flash != null) {
        const f = clamp01((t - s.flash) / 520);
        if (f < 1) c.lerpColors(new THREE.Color(RED), new THREE.Color(base), f);
      }
      // 次の文字が入る枠は、シアンでゆっくり脈打つ（カーソルの代わり）
      const cur = i === this.cursor && s.state === 'ghost';
      const beat = cur ? 0.5 + 0.5 * Math.sin(t * 0.008) : 0;
      if (cur) c.setHex(ACC);
      s.mat.color.copy(c);
      s.mat.opacity = (cur ? 0.45 + 0.55 * beat : 1) * k;
      s.fillMat.opacity = cur ? 0.25 + 0.35 * beat : s.state === 'right' ? 0.35 : s.state === 'bad' ? 0 : 0;
      if (s.state === 'right') s.fillMat.color.setHex(0x0f3e47);

      // 前に重ねる文字
      const sp = st.project(s.g.position);
      const o = s.fade != null ? 1 - clamp01((t - s.fade) / 160) : k;
      this.set(i, sp.x + (glitching ? (Math.random() - 0.5) * 6 : 0), sp.y, sp.s, sy, o);
    });

    // 光の筋：ふだんはゆっくり、選んだ直後は速く長く流れて、すぐ落ち着く
    const tn = this.tunnel;
    if (tn && !this.still) {
      this.speed *= Math.exp(-dt / 260);
      const sp = 0.25 + this.speed * 9;
      const len = 40 + this.speed * 700;
      tn.seeds.forEach((p, i) => {
        p.z += sp * dt;
        if (p.z > st.dist * 0.6) p.z -= 3200 + st.dist * 0.6;
        tn.pos.set([p.x, p.y, p.z, p.x, p.y, p.z - len], i * 6);
      });
      tn.geo.attributes.position.needsUpdate = true;
      tn.mat.opacity = 0.16 + this.speed * 0.5;
    }
    for (let i = this.fx.length - 1; i >= 0; i--) if (!this.fx[i](dt)) this.fx.splice(i, 1);
    if (this.still) return this.fx.length > 0;
    return true;
  }
}

/** 画面の後ろに置く立体の台 */
export function KeyStage({ fx }: { fx: KeyFx }) {
  const { width: w, height: h } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
      <Stage3D w={w} h={h} onReady={fx.attach} />
    </View>
  );
}

/** 画面の前に置く文字。chars は欄ごとの文字、colors と sizes はその色と大きさ */
export function KeyLabels({ fx, chars, colors, sizes }: { fx: KeyFx; chars: string[]; colors: string[]; sizes: number[] }) {
  useSyncExternalStore(fx.subscribe, fx.version, fx.version);
  const label = (size: number, color: string) => ({ fontSize: size, lineHeight: size + 10, fontWeight: '900' as const, letterSpacing: -1, color });
  return (
    <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      {chars.map((ch, i) => (ch && i < MAX ? <Label3D key={i} a={fx.labels[i]} text={ch} style={label(sizes[i], colors[i])} /> : null))}
      {fx.fly.ch ? <Label3D a={fx.fly.a} text={fx.fly.ch} style={label(fx.fly.size, fx.fly.color)} /> : null}
    </View>
  );
}
