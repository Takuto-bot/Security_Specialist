// ホームの奥にある「用語の宇宙」。用語が線の箱になって空間に漂い、近い語どうしが細い線でつながる。
// 線の上を光の粒（パケット）が行き来する。背景のコードで打ち終わった語は、その行から奥へ飛んで仲間に加わる。
// 前回まちがえた語は赤い箱。画面を押すと押した所に光の輪が広がり、カメラが奥へ突っ込んで問題へ移る
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { useWindowDimensions } from 'react-native';
import * as THREE from 'three';
import { strokeText } from '../lib/strokeFont';
import { Stage3D, type Frame, type Stage, clamp01, easeInOut, easeOut, shock, sparks } from './Stage3D';

const ACC = 0x2fd4f0;
const RED = 0xff453a;
const TEXT_H = 26;
/** 漂う語の数の上限。超えたら古いものから消える */
const MAX_TERMS = 44;
const FLY_MS = 1500;
const WARP_MS = 900;

export type TermSpaceHandle = {
  /** 打ち終わった語を、画面の (x, y) から奥へ飛ばす */
  launch: (word: string, x: number, y: number) => void;
  /** 押した所に光の輪と火花 */
  burst: (x: number, y: number) => void;
  /** 押した所 (x, y) にいちばん近い語の箱へ、カメラが飛びこむ。終わったら onEnd */
  warp: (onEnd: () => void, x?: number, y?: number) => void;
  /** 突っ込んだ所から戻ってくる */
  back: () => void;
  /** 見えていない間は止める */
  setActive: (on: boolean) => void;
};

type Term = {
  word: string;
  g: THREE.Group;
  text: THREE.LineBasicMaterial;
  box: THREE.LineBasicMaterial;
  home: THREE.Vector3;
  seed: number;
  born: number;
  /** 飛んでいる間だけ：出発点と、尾を引く線 */
  from?: THREE.Vector3;
  s0?: number;
  tail?: THREE.Line;
  dying?: number;
};

function buildTerm(word: string, hot: boolean) {
  const { segs, width } = strokeText(word, TEXT_H);
  const g = new THREE.Group();
  const bw = width + 30;
  const bh = TEXT_H + 26;
  const bd = 24;
  const pos = new Float32Array((segs.length / 4) * 6);
  for (let i = 0, j = 0; i < segs.length; i += 4, j += 6) pos.set([segs[i], segs[i + 1], bd / 2 + 0.5, segs[i + 2], segs[i + 3], bd / 2 + 0.5], j);
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const text = new THREE.LineBasicMaterial({ color: hot ? 0xff8a82 : 0x9fe6f2, transparent: true });
  g.add(new THREE.LineSegments(tg, text));
  const boxGeo = new THREE.BoxGeometry(bw, bh, bd);
  const box = new THREE.LineBasicMaterial({ color: hot ? RED : ACC, transparent: true });
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), box));
  boxGeo.dispose();
  // 箱の左上の角に小さな印（端末の窓の点のつもり）
  const tick = new THREE.BufferGeometry();
  tick.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-bw / 2 + 6, bh / 2 - 6, bd / 2, -bw / 2 + 14, bh / 2 - 6, bd / 2]), 3));
  g.add(new THREE.LineSegments(tick, box));
  return { g, text, box };
}

function disposeGroup(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose();
  });
}

export const TermSpace = forwardRef<TermSpaceHandle, { seed: string[]; hot: string[]; still: boolean }>(function TermSpace({ seed, hot, still }, ref) {
  const { width: w, height: h } = useWindowDimensions();
  const api = useRef<TermSpaceHandle | null>(null);
  const props = useRef({ seed, hot, still });
  useEffect(() => {
    props.current = { seed, hot, still };
  });

  useImperativeHandle(ref, () => ({
    launch: (...a) => api.current?.launch(...a),
    burst: (...a) => api.current?.burst(...a),
    warp: (onEnd, x, y) => (api.current ? api.current.warp(onEnd, x, y) : onEnd()),
    back: () => api.current?.back(),
    setActive: (on) => api.current?.setActive(on),
  }));

  const onReady = (st: Stage): Frame => {
    const { scene, camera, dist } = st;
    const { seed, hot, still } = props.current;
    const hotSet = new Set(hot.map((x) => x.toUpperCase()));
    scene.fog = new THREE.Fog(0x000000, dist * 0.95, dist * 2.5);
    scene.add(camera);

    // 空間の真ん中を軸に、全体をゆっくり揺らす
    const pivot = new THREE.Vector3(w / 2, -h / 2, -1300);
    const root = new THREE.Group();
    root.position.copy(pivot);
    scene.add(root);

    const tan = Math.tan((15 * Math.PI) / 180);
    const randomHome = () => {
      const z = -700 - Math.random() * 2400;
      const hh = (dist - z) * tan * 0.86;
      const hw = hh * (w / h);
      return new THREE.Vector3(w / 2 + (Math.random() * 2 - 1) * hw, -h / 2 + (Math.random() * 2 - 1) * hh, z).sub(pivot);
    };

    const terms: Term[] = [];
    let now = 0;
    const add = (word: string, born: number) => {
      const { g, text, box } = buildTerm(word, hotSet.has(word.toUpperCase()));
      const t: Term = { word, g, text, box, home: randomHome(), seed: Math.random() * 100, born };
      g.position.copy(t.home);
      root.add(g);
      terms.push(t);
      return t;
    };
    seed.slice(0, 28).forEach((wd) => add(wd, -9999));

    /* つながりの線：それぞれの語から近い2つへ */
    const MAX_E = 90;
    const ePos = new Float32Array(MAX_E * 6);
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    const eMat = new THREE.LineBasicMaterial({ color: 0x1f6b78, transparent: true, opacity: 0.4 });
    root.add(new THREE.LineSegments(eGeo, eMat));
    let edges: [Term, Term][] = [];
    const relink = () => {
      const seen = new Set<string>();
      edges = [];
      for (const a of terms) {
        if (a.dying != null) continue;
        const near = terms.filter((b) => b !== a && b.dying == null).sort((p, q) => p.home.distanceTo(a.home) - q.home.distanceTo(a.home)).slice(0, 2);
        for (const b of near) {
          const key = [a.word, b.word].sort().join('|');
          if (seen.has(key) || edges.length >= MAX_E) continue;
          seen.add(key);
          edges.push([a, b]);
        }
      }
      eGeo.setDrawRange(0, edges.length * 2);
    };
    relink();

    /* パケット：線の上を走る光の粒 */
    const MAX_P = 28;
    const pPos = new Float32Array(MAX_P * 3).fill(99999);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: ACC, size: 3.5, sizeAttenuation: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    root.add(new THREE.Points(pGeo, pMat));
    const packets: { e: number; t0: number; dur: number; rev: boolean }[] = [];
    let nextPacket = 0;

    /* ちり：奥から手前へゆっくり流れる */
    const N_DUST = 420;
    const dPos = new Float32Array(N_DUST * 3);
    for (let i = 0; i < N_DUST; i++) dPos.set([w / 2 + (Math.random() - 0.5) * w * 4, -h / 2 + (Math.random() - 0.5) * h * 3, -3200 + Math.random() * (dist + 3000)], i * 3);
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    const dMat = new THREE.PointsMaterial({ color: 0x3d8794, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.8 });
    scene.add(new THREE.Points(dGeo, dMat));

    /* 突っ込むときの流れる線 */
    const N_STREAK = 180;
    const sPos = new Float32Array(N_STREAK * 6);
    const sSeed = Array.from({ length: N_STREAK }, () => ({ x: w / 2 + (Math.random() - 0.5) * w * 3, y: -h / 2 + (Math.random() - 0.5) * h * 2.4, z: -3400 + Math.random() * 3400 }));
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sMat = new THREE.LineBasicMaterial({ color: ACC, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const streaks = new THREE.LineSegments(sGeo, sMat);
    streaks.frustumCulled = false;
    scene.add(streaks);


    const fx: ((dt: number) => boolean)[] = [];
    /** 飛びこみ：target は飛びこむ語、to はその箱の真ん中（世界の座標）、rx・ry は揺れを止めた角度 */
    let warp: { t0: number; dir: 1 | -1; onEnd?: () => void; done?: boolean; target?: Term; to: THREE.Vector3; rx: number; ry: number } | null = null;
    let lastTo = new THREE.Vector3();
    let active = true;
    const home = camera.position.clone();
    const v = new THREE.Vector3();

    const handle: TermSpaceHandle = {
      launch: (word, x, y) => {
        if (still || !active || warp) return;
        const t = add(word, now);
        root.updateMatrixWorld();
        t.from = root.worldToLocal(st.at(x, y, 0));
        t.s0 = 11 / TEXT_H;
        t.g.position.copy(t.from);
        t.g.scale.setScalar(t.s0);
        const tg = new THREE.BufferGeometry().setFromPoints([t.from.clone(), t.from.clone()]);
        t.tail = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: ACC, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        t.tail.frustumCulled = false;
        root.add(t.tail);
        fx.push(sparks(scene, st.at(x, y, 0), ACC, 14, 160, 2.5));
        // 多すぎたら古い語から消す
        const alive = terms.filter((q) => q.dying == null);
        if (alive.length > MAX_TERMS) alive[0].dying = now;
        relink();
        st.wake();
      },
      burst: (x, y) => {
        if (still) return;
        const p = st.at(x, y, 0);
        fx.push(shock(scene, p, ACC, 90, 520), shock(scene, p, 0x9fe6f2, 40, 300), sparks(scene, p, ACC, 34, 340, 3));
        st.wake();
      },
      warp: (onEnd, x = w / 2, y = h / 2) => {
        if (still) return onEnd();
        // 押した所にいちばん近く見える語（手前すぎず、奥すぎないもの）
        root.updateMatrixWorld();
        let best: Term | undefined;
        let bestD = Infinity;
        for (const q of terms) {
          if (q.dying != null || q.from) continue;
          const wp = q.g.getWorldPosition(new THREE.Vector3());
          const sp = st.project(wp);
          if (sp.x < 0 || sp.x > w || sp.y < 0 || sp.y > h) continue;
          const d = Math.hypot(sp.x - x, sp.y - y) + Math.abs(wp.z + 1400) * 0.05;
          if (d < bestD) {
            bestD = d;
            best = q;
          }
        }
        const to = best ? best.g.getWorldPosition(new THREE.Vector3()) : st.at(x, y, -1400);
        warp = { t0: now, dir: 1, onEnd, target: best, to, rx: root.rotation.x, ry: root.rotation.y };
        st.wake();
      },
      back: () => {
        if (still || !warp) return;
        warp = { t0: now, dir: -1, to: lastTo, rx: warp.rx, ry: warp.ry };
        st.wake();
      },
      setActive: (on) => {
        active = on;
        if (on) st.wake();
      },
    };
    api.current = handle;

    return (t, dt) => {
      now = t;
      const T = still ? 2000 : t;
      // 飛びこむ間は、全体の揺れを止める
      root.rotation.y = warp ? warp.ry : Math.sin(T * 0.00011) * 0.16;
      root.rotation.x = warp ? warp.rx : Math.cos(T * 0.00008) * 0.07;

      // 語：漂う・飛ぶ・消える
      for (let i = terms.length - 1; i >= 0; i--) {
        const q = terms[i];
        let a = clamp01((t - q.born) / 500);
        if (q.from) {
          const k = clamp01((t - q.born) / FLY_MS);
          const e = easeInOut(k);
          q.g.position.lerpVectors(q.from, q.home, e);
          q.g.scale.setScalar(q.s0! + (1 - q.s0!) * e);
          q.g.rotation.y = (1 - e) * Math.PI * 2 * (q.seed > 50 ? 1 : -1);
          a = 1;
          const tp = q.tail!.geometry.attributes.position as THREE.BufferAttribute;
          v.lerpVectors(q.from, q.home, easeInOut(clamp01(k - 0.12)));
          tp.setXYZ(0, v.x, v.y, v.z);
          tp.setXYZ(1, q.g.position.x, q.g.position.y, q.g.position.z);
          tp.needsUpdate = true;
          (q.tail!.material as THREE.LineBasicMaterial).opacity = 1 - k;
          if (k >= 1) {
            root.remove(q.tail!);
            disposeGroup(q.tail!);
            q.from = q.tail = undefined;
          }
        } else {
          q.g.position.set(q.home.x + Math.sin(T * 0.0004 + q.seed) * 30, q.home.y + Math.cos(T * 0.00033 + q.seed) * 22, q.home.z);
          q.g.rotation.y = Math.sin(T * 0.00035 + q.seed) * 0.45;
          q.g.rotation.x = Math.cos(T * 0.0003 + q.seed) * 0.12;
        }
        if (q.dying != null) {
          const k = clamp01((t - q.dying) / 600);
          a *= 1 - k;
          if (k >= 1) {
            root.remove(q.g);
            disposeGroup(q.g);
            terms.splice(i, 1);
            relink();
            continue;
          }
        }
        // 生まれたては明るく、すぐ落ち着く
        const fresh = q.born > 0 ? Math.max(0, 1 - (t - q.born) / 2400) : 0;
        q.text.opacity = a * (0.5 + fresh * 0.5);
        q.box.opacity = a * (0.26 + fresh * 0.6);
        // 飛びこむ語は明るく、ほかの語は消えていく
        if (warp?.target === q) {
          q.text.opacity = 1;
          q.box.opacity = 1;
        } else if (warp) {
          const k = clamp01((t - warp.t0) / WARP_MS);
          const f = warp.dir === 1 ? k : 1 - k;
          q.text.opacity *= 1 - f * 0.9;
          q.box.opacity *= 1 - f * 0.9;
        }
      }

      // つながりの線
      edges.forEach(([p, q], i) => {
        ePos.set([p.g.position.x, p.g.position.y, p.g.position.z, q.g.position.x, q.g.position.y, q.g.position.z], i * 6);
      });
      eGeo.attributes.position.needsUpdate = true;

      // パケット
      if (!still && t > nextPacket && edges.length) {
        nextPacket = t + 160 + Math.random() * 260;
        if (packets.length < MAX_P) packets.push({ e: Math.floor(Math.random() * edges.length), t0: t, dur: 700 + Math.random() * 900, rev: Math.random() < 0.5 });
      }
      for (let i = 0; i < MAX_P; i++) pPos.set([99999, 99999, 99999], i * 3);
      for (let i = packets.length - 1; i >= 0; i--) {
        const pk = packets[i];
        const k = (t - pk.t0) / pk.dur;
        const e = edges[pk.e];
        if (k >= 1 || !e) {
          packets.splice(i, 1);
          continue;
        }
        const [a, b] = pk.rev ? [e[1], e[0]] : e;
        v.lerpVectors(a.g.position, b.g.position, k);
        pPos.set([v.x, v.y, v.z], i * 3);
      }
      pGeo.attributes.position.needsUpdate = true;

      // 突っ込む・戻る
      // 押した所の語の箱へ、カメラが加速しながら飛びこむ。箱の前の面をくぐると、箱の線が画面の外へ抜けて暗くなる
      let wk = 0;
      if (warp) {
        const k = clamp01((t - warp.t0) / WARP_MS);
        wk = warp.dir === 1 ? easeInOut(k) : 1 - easeOut(k);
        if (warp.target) warp.to.copy(warp.target.g.getWorldPosition(v));
        lastTo = warp.to.clone();
        if (warp.dir === 1 && k >= 1 && !warp.done) {
          warp.done = true;
          warp.onEnd?.();
        }
        if (warp.dir === -1 && k >= 1) warp = null;
      }
      const goal = warp ? warp.to : lastTo;
      camera.position.set(home.x + (goal.x - home.x) * wk, home.y + (goal.y - home.y) * wk, home.z + (goal.z - home.z) * wk);
      camera.fov = 30 + wk * 30;
      camera.updateProjectionMatrix();
      eMat.opacity = 0.4 * (1 - wk);
      pMat.opacity = 1 - wk;
      sMat.opacity = Math.min(0.45, wk * 0.8);

      // ちりは奥から手前へ。突っ込む間は速く流れる
      const speed = (0.02 + wk * 6) * dt;
      for (let i = 0; i < N_DUST; i++) {
        let z = dPos[i * 3 + 2] + speed;
        if (z > camera.position.z) z -= 3400 + dist;
        dPos[i * 3 + 2] = z;
      }
      dGeo.attributes.position.needsUpdate = true;
      if (wk > 0) {
        const len = 60 + wk * 900;
        sSeed.forEach((p, i) => {
          p.z += wk * 9 * dt;
          if (p.z > camera.position.z) p.z -= 3600;
          sPos.set([p.x, p.y, p.z, p.x, p.y, p.z - len], i * 6);
        });
        sGeo.attributes.position.needsUpdate = true;
      }

      for (let i = fx.length - 1; i >= 0; i--) if (!fx[i](dt)) fx.splice(i, 1);
      if (still) return false;
      return active || fx.length > 0 || (warp != null && !warp.done);
    };
  };

  return <Stage3D w={w} h={h} onReady={onReady} style={{ position: 'absolute', left: 0, top: 0 }} />;
});
