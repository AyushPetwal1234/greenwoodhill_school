import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BT, DY, LEAVES, PH, PW, POLAROIDS, SPREADS, SPREAD_LIST, TEX_H, TEX_W } from "./config";
import { canvas, getFonts, grainCanvas, loadFonts, loadImage, paintCover, paintPage, WIN } from "./paper";
import { buildAdmissions, buildBus, buildClassrooms, buildSports, buildWeek, buildWelcome, disposePopupMaterials, type Pop } from "./popups";
import { img } from "@/content/media";

export type SceneOpts = {
  host: HTMLElement;
  lite: boolean;
  reduced: boolean;
  video: boolean;
  startClosed: boolean;
  onSpread: (s: number) => void;
  /** called every frame with the projected fore-edge position of each index tab (px in the host) */
  onTabs?: (tabs: { x: number; y: number; a: number; len: number }[] | null) => void;
};

const N = 22; // segments along a leaf
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Heavy board: swings, lands, and bounces a little on the table (never passes through it). */
const coverEase = (t: number) => {
  if (t < 0.64) {
    const u = t / 0.64;
    return u * u * (3 - 2 * u) * (0.6 + 0.4 * u);
  }
  const u = (t - 0.64) / 0.36;
  return 1 - 0.05 * Math.abs(Math.sin(u * Math.PI * 2.2)) * (1 - u);
};

type Leaf = {
  geo: THREE.BufferGeometry;
  pos: Float32Array;
  front: THREE.Mesh;
  back: THREE.Mesh | null;
  t: number;
  v: number;
  dirty: boolean;
  tw: { from: number; to: number; t0: number; delay: number; dur: number; cover: boolean } | null;
  frontU?: { uOn: { value: number } };
  backU?: { uOn: { value: number } };
};

export default class BookScene {
  o: SceneOpts;
  renderer!: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  book = new THREE.Group();
  key!: THREE.DirectionalLight;
  leaves: Leaf[] = [];
  cover = new THREE.Group();
  pops: Pop[] = [];
  popO = new Float32Array(SPREADS);
  popV = new Float32Array(SPREADS);
  popAt = new Float32Array(SPREADS).fill(-1);
  blockR!: THREE.Mesh;
  blockL!: THREE.Mesh;
  spread = -1; // target spread, -1 = closed
  now = 0;
  last = 0;
  raf = 0;
  running = false;
  visible = true;
  disposed = false;
  ready = false;
  tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  drag: null | { kind: "page"; sx: number; sy: number; leaf: number; dir: 1 | -1; started: boolean; px: number; lastX: number; vx: number; w: number } | { kind: "bus" } = null;
  hoverPage = false;
  video?: HTMLVideoElement;
  vtex?: THREE.VideoTexture;
  filmU: { uOn: { value: number } }[] = [];
  vidSpread = -1;
  vidWant = 0;
  disposers: (() => void)[] = [];
  fan = 0;
  textures: THREE.Texture[] = [];
  dpr = 1;
  tmp = new THREE.Vector3();
  closedness = 1;

  constructor(o: SceneOpts) {
    this.o = o;
  }

  async init() {
    const { host, lite } = this.o;
    const r = new THREE.WebGLRenderer({ antialias: !lite, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
    this.renderer = r;
    r.setClearColor(0x000000, 0);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.02;
    r.domElement.setAttribute("aria-hidden", "true");
    r.domElement.className = "hb__canvas";
    host.appendChild(r.domElement);
    this.disposers.push(() => r.domElement.remove());

    const pm = new THREE.PMREMGenerator(r);
    const env = pm.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = env.texture;
    this.scene.environmentIntensity = 0.5;
    pm.dispose();
    this.disposers.push(() => env.dispose());

    this.key = new THREE.DirectionalLight(0xfff0da, 3.0);
    this.key.position.set(-2.4, 4.4, 3.2);
    this.key.castShadow = true;
    const sh = this.key.shadow;
    const ms = lite ? 1024 : 2048;
    sh.mapSize.set(ms, ms);
    sh.camera.left = -3.6;
    sh.camera.right = 3.6;
    sh.camera.top = 3.4;
    sh.camera.bottom = -3.4;
    sh.camera.near = 1;
    sh.camera.far = 14;
    sh.bias = -0.0005;
    sh.normalBias = 0.012;
    sh.radius = 5;
    sh.blurSamples = 12;
    this.scene.add(this.key, this.key.target);
    this.scene.add(new THREE.HemisphereLight(0xfff8ee, 0xe8dcc4, 0.45));

    const fonts = getFonts();
    await document.fonts?.ready;
    await loadFonts(fonts);
    const K = lite ? 1 : 1.33;
    const stills = await Promise.all(SPREAD_LIST.map((s) => loadImage(s.still)));
    const coverCanvas = await paintCover(fonts, K);
    if (this.disposed) return;

    // ground: soft shadow catcher + a blurred contact shadow under the book
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.ShadowMaterial({ opacity: 0.3 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.002;
    ground.receiveShadow = true;
    this.scene.add(ground);
    const cs = canvas(256, 256);
    const cx = cs.getContext("2d")!;
    const rg = cx.createRadialGradient(128, 128, 20, 128, 128, 128);
    rg.addColorStop(0, "rgba(40,28,10,0.7)");
    rg.addColorStop(0.5, "rgba(40,28,10,0.26)");
    rg.addColorStop(1, "rgba(40,28,10,0)");
    cx.fillStyle = rg;
    cx.fillRect(0, 0, 256, 256);
    const contact = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cs), transparent: true, depthWrite: false, opacity: 0.85 }));
    contact.rotation.x = -Math.PI / 2;
    contact.position.set(0.0, -0.0015, 0.05);
    this.scene.add(contact);

    this.scene.add(this.book);
    const aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
    const tex = (c: HTMLCanvasElement, mirror = false) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = aniso;
      if (mirror) {
        t.wrapS = THREE.RepeatWrapping;
        t.repeat.x = -1;
        t.offset.x = 1;
      }
      this.textures.push(t);
      return t;
    };
    const grain = new THREE.CanvasTexture(grainCanvas(256));
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    grain.repeat.set(5, 7);
    this.textures.push(grain);

    // video texture shared by every film page
    if (this.o.video) {
      const v = document.createElement("video");
      v.muted = true;
      v.loop = false;
      v.playsInline = true;
      v.preload = "auto";
      v.crossOrigin = "anonymous";
      v.setAttribute("aria-hidden", "true");
      v.style.cssText = "position:fixed;width:2px;height:2px;opacity:0;pointer-events:none;left:0;top:0";
      v.src = "/media/video/campus-film.mp4";
      document.body.appendChild(v);
      this.video = v;
      this.vtex = new THREE.VideoTexture(v);
      this.vtex.colorSpace = THREE.SRGBColorSpace;
      this.disposers.push(() => {
        v.pause();
        v.removeAttribute("src");
        v.load();
        v.remove();
      });
      v.addEventListener("timeupdate", () => {
        const sp = SPREAD_LIST[this.vidSpread];
        if (sp && v.currentTime >= sp.seg[1]) v.currentTime = sp.seg[0];
      });
    }
    const winRect = new THREE.Vector4(WIN.x / TEX_W, 1 - (WIN.y + WIN.h) / TEX_H, WIN.w / TEX_W, WIN.h / TEX_H);
    const crop = WIN.w / WIN.h / (16 / 9);

    const pageMat = (c: HTMLCanvasElement, back: boolean, film: boolean) => {
      const m = new THREE.MeshStandardMaterial({ map: tex(c, back), bumpMap: grain, bumpScale: 0.7, roughness: 0.92, metalness: 0, side: back ? THREE.BackSide : THREE.FrontSide });
      let u: { uOn: { value: number } } | undefined;
      if (film && this.vtex) {
        const uOn = { value: 0 };
        u = { uOn };
        const vt = this.vtex;
        m.onBeforeCompile = (s) => {
          s.uniforms.uVid = { value: vt };
          s.uniforms.uOn = uOn;
          s.uniforms.uRect = { value: winRect };
          s.uniforms.uCrop = { value: crop };
          s.fragmentShader = s.fragmentShader
            .replace("#include <common>", "#include <common>\nuniform sampler2D uVid;uniform float uOn;uniform vec4 uRect;uniform float uCrop;")
            .replace(
              "#include <map_fragment>",
              `#include <map_fragment>
              { vec2 vl=(vMapUv-uRect.xy)/uRect.zw;
                if(uOn>0.001&&vl.x>0.0&&vl.x<1.0&&vl.y>0.0&&vl.y<1.0){
                  vec3 vc=texture2D(uVid,vec2(0.5+(vl.x-0.5)*uCrop,vl.y)).rgb;
                  diffuseColor.rgb=mix(diffuseColor.rgb,pow(vc,vec3(2.2)),uOn); } }`,
            );
        };
      }
      return { m, u };
    };

    // leaves
    const mkLeaf = (frontC: HTMLCanvasElement | null, backC: HTMLCanvasElement | null, frontFilm: boolean, backFilm: boolean): Leaf => {
      const pos = new Float32Array((N + 1) * 2 * 3);
      const uv = new Float32Array((N + 1) * 2 * 2);
      const idx: number[] = [];
      for (let j = 0; j <= N; j++) {
        const s = j / N;
        uv.set([s, 0, s, 1], j * 4);
        if (j < N) {
          const a = j * 2;
          idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(pos.length), 3));
      const fm = frontC ? pageMat(frontC, false, frontFilm) : null;
      const bm = backC ? pageMat(backC, true, backFilm) : null;
      const front = new THREE.Mesh(geo, fm ? fm.m : new THREE.MeshStandardMaterial());
      front.castShadow = front.receiveShadow = true;
      front.frustumCulled = false;
      this.book.add(front);
      let back: THREE.Mesh | null = null;
      if (bm) {
        back = new THREE.Mesh(geo, bm.m);
        back.castShadow = false;
        back.receiveShadow = true;
        back.frustumCulled = false;
        this.book.add(back);
      }
      return { geo, pos, front, back, t: 0, v: 0, dirty: true, tw: null, frontU: fm?.u, backU: bm?.u };
    };

    const pageCanvas = (s: number, side: "L" | "R") => {
      const sp = SPREAD_LIST[s];
      const film = side === "R" ? sp.filmOnRight : !sp.filmOnRight;
      return { c: paintPage({ sp, n: s + 1, film, spineRight: side === "L" }, fonts, film ? stills[s] : null, K), film };
    };
    this.filmU = [];
    // leaf 0 is the cover board, built below. Leaves 1..6.
    this.leaves[0] = { geo: new THREE.BufferGeometry(), pos: new Float32Array(0), front: new THREE.Mesh(), back: null, t: 0, v: 0, dirty: true, tw: null };
    for (let i = 1; i <= 6; i++) {
      const R = pageCanvas(i - 1, "R");
      const L = i <= 5 ? pageCanvas(i, "L") : null;
      this.leaves[i] = mkLeaf(R.c, L ? L.c : null, R.film, L ? L.film : false);
    }
    // which uniform drives the film of each spread
    for (let s = 0; s < SPREADS; s++) {
      const sp = SPREAD_LIST[s];
      const lf = sp.filmOnRight ? this.leaves[s + 1].frontU : s === 0 ? undefined : this.leaves[s].backU;
      this.filmU[s] = lf ?? { uOn: { value: 0 } };
    }
    // spread 0's left page is the inside of the cover; its film (if any) is not used (spread 0 has film on the right)

    // cloth tile for the boards
    const clothC = canvas(128, 128);
    const clx = clothC.getContext("2d")!;
    clx.fillStyle = "#0a7a4c";
    clx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 2) {
      clx.fillStyle = "rgba(0,0,0,0.12)";
      clx.fillRect(0, i, 128, 1);
      clx.fillStyle = "rgba(255,255,255,0.06)";
      clx.fillRect(i, 0, 1, 128);
    }
    const clothT = new THREE.CanvasTexture(clothC);
    clothT.colorSpace = THREE.SRGBColorSpace;
    clothT.wrapS = clothT.wrapT = THREE.RepeatWrapping;
    clothT.repeat.set(10, 12);
    this.textures.push(clothT);
    const cloth = new THREE.MeshStandardMaterial({ map: clothT, bumpMap: clothT, bumpScale: 1.2, roughness: 0.95 });
    const bw = PW + 0.05;
    const bh = PH + 0.1;
    const boardGeo = new THREE.BoxGeometry(bw, BT, bh);
    // back board
    const back = new THREE.Mesh(boardGeo, cloth);
    back.position.set(bw / 2 - 0.02, BT / 2, 0);
    back.castShadow = back.receiveShadow = true;
    this.book.add(back);
    // cover board: cloth box, printed top, pasted caption page underneath
    const cb = new THREE.Mesh(boardGeo, cloth);
    cb.castShadow = cb.receiveShadow = true;
    cb.position.set(bw / 2 - 0.02, 0, 0);
    const printed = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshStandardMaterial({ map: tex(coverCanvas), roughness: 0.9, bumpMap: clothT, bumpScale: 0.8 }));
    printed.rotation.x = -Math.PI / 2;
    printed.position.set(bw / 2 - 0.02, BT / 2 + 0.0008, 0);
    printed.receiveShadow = true;
    const inner = pageCanvas(0, "L");
    const innerMesh = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: tex(inner.c), bumpMap: grain, bumpScale: 0.7, roughness: 0.92 }));
    innerMesh.rotation.set(Math.PI / 2, 0, Math.PI);
    innerMesh.position.set(PW / 2, -BT / 2 - 0.0008, 0);
    innerMesh.receiveShadow = true;
    this.cover.add(cb, printed, innerMesh);
    this.book.add(this.cover);

    // page-block edges (the stacks of paper), with printed lines
    const edgeC = canvas(8, 64);
    const ex = edgeC.getContext("2d")!;
    ex.fillStyle = "#f4eddc";
    ex.fillRect(0, 0, 8, 64);
    ex.fillStyle = "rgba(120,100,60,0.45)";
    ex.fillRect(0, 62, 8, 2);
    const mkBlock = (right: boolean) => {
      const t = new THREE.CanvasTexture(edgeC);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(t);
      const m = new THREE.Mesh(new THREE.BoxGeometry(PW - 0.05, 1, PH - 0.05), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
      m.position.x = right ? 0.04 + (PW - 0.05) / 2 : -(0.04 + (PW - 0.05) / 2);
      m.castShadow = m.receiveShadow = true;
      this.book.add(m);
      return m;
    };
    this.blockR = mkBlock(true);
    this.blockL = mkBlock(false);

    // pop-ups, one group per spread
    const photos = POLAROIDS.map((k) => {
      const t = new THREE.TextureLoader().load(`/_next/image?url=${encodeURIComponent(img(k).src)}&w=384&q=85`);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = aniso;
      this.textures.push(t);
      return t;
    });
    this.pops = [buildWelcome(fonts), buildAdmissions(fonts), buildClassrooms(fonts), buildSports(fonts), buildBus(fonts), buildWeek(fonts, photos)];
    this.pops.forEach((p, s) => {
      const yl = s === 0 ? BT : BT + 0.002 + s * DY;
      const yr = BT + 0.002 + (5 - s) * DY;
      // base sits just into the higher page so every card touches paper on both sides
      p.group.position.set(0, Math.min(yl, yr) - 0.004, 0.12);
      p.group.scale.set(0.9, 0.86, 1);
      p.group.visible = false;
      this.book.add(p.group);
      void s;
    });
    this.disposers.push(() => {
      this.pops.forEach((p) => p.dispose());
      disposePopupMaterials();
    });

    // starting state
    const open = !this.o.startClosed;
    if (open) {
      this.leaves[0].t = 1;
      this.spread = 0;
      this.popO[0] = 1;
    }
    this.layout();
    this.bindEvents();
    this.resize();
    this.ready = true;
    this.frame(0);
    this.start();
  }

  /** world-space layout that depends on the leaves' turn state */
  layoutPositions() {
    const L = this.leaves;
    let right = 1; // the back leaf
    let left = 0;
    for (let i = 1; i <= 5; i++) {
      const t = L[i].t;
      if (t < 0.02) right += 1;
      else if (t > 0.98) left += 1;
    }
    const topR = BT + 0.002 + (right - 1) * DY;
    const topL = BT + 0.002 + left * DY;
    this.blockR.scale.y = Math.max(0.001, topR - BT - 0.001);
    this.blockR.position.y = BT + this.blockR.scale.y / 2;
    this.blockL.scale.y = Math.max(0.001, topL - BT - 0.001);
    this.blockL.position.y = BT + this.blockL.scale.y / 2;
    const rm = this.blockR.material as THREE.MeshStandardMaterial;
    const lm = this.blockL.material as THREE.MeshStandardMaterial;
    rm.map!.repeat.set(1, this.blockR.scale.y / DY);
    lm.map!.repeat.set(1, this.blockL.scale.y / DY);
    this.blockR.visible = right > 1.01;
    this.blockL.visible = left > 0.01;
  }

  setLeaf(i: number) {
    const lf = this.leaves[i];
    const t = clamp(lf.t + (i >= 1 && i <= 5 ? this.fan * Math.sin((i * 1.3) % 3) * 0.5 + (i >= 1 ? this.fan * 0.5 : 0) : 0), 0, 1);
    if (i === 0) {
      const yR = BT + 0.002 + 5 * DY + DY + BT / 2 + 0.002;
      const yL = BT / 2;
      this.cover.rotation.z = Math.PI * clamp(lf.t);
      this.cover.position.y = lerp(yR, yL, clamp(lf.t));
      return;
    }
    const yR = BT + 0.002 + (6 - i) * DY;
    const yL = BT + 0.002 + i * DY;
    const py = lerp(yR, yL, clamp(lf.t)) + Math.sin(Math.PI * t) * 0.01;
    const v = lf.v;
    const curl = clamp(-v * 0.32, -1.1, 1.1) - 0.24 * Math.sin(2 * Math.PI * t) * Math.min(1, Math.sin(Math.PI * t) * 3);
    const p = lf.pos;
    const du = PW / N;
    let x = 0;
    let y = py;
    const base = Math.PI * t;
    const rest = 0.05 * (1 - 2 * t);
    for (let j = 0; j <= N; j++) {
      const s = j / N;
      const th = base + curl * Math.pow(s, 1.4) + rest * (1 - s);
      if (j > 0) {
        x += Math.cos(th) * du;
        y += Math.sin(th) * du;
      }
      const k = j * 6;
      p[k] = x;
      p[k + 1] = y;
      p[k + 2] = PH / 2;
      p[k + 3] = x;
      p[k + 4] = y;
      p[k + 5] = -PH / 2;
    }
    lf.geo.attributes.position.needsUpdate = true;
    lf.geo.computeVertexNormals();
    lf.geo.computeBoundingSphere();
    lf.dirty = false;
  }

  layout() {
    for (let i = 0; i <= 6; i++) if (i === 0 || this.leaves[i].dirty) this.setLeaf(i);
    this.layoutPositions();
  }

  // ----- control -----
  /** Turn leaves so that spread s is open (s = -1 closes the book). */
  goTo(s: number, opts: { slow?: boolean } = {}) {
    s = Math.max(-1, Math.min(SPREADS - 1, s));
    if (s === this.spread || !this.ready) return;
    const cur = this.spread;
    this.spread = s;
    const dir = s > cur ? 1 : -1;
    const lo = Math.min(s, cur);
    const hi = Math.max(s, cur);
    let k = 0;
    const count = hi - lo;
    for (let i = lo + 1; i <= hi; i++) {
      // leaf i is turned exactly when the open spread is >= i
      const idx = i;
      const lf = this.leaves[idx];
      const delay = (dir > 0 ? k : count - 1 - k) * (count > 1 ? 0.085 : 0);
      this.tween(lf, dir > 0 ? 1 : 0, delay, idx === 0 ? 1.9 : count > 1 ? 0.8 : opts.slow ? 1.2 : 1.0, idx === 0);
      k++;
    }
    this.o.onSpread(s);
  }
  tween(lf: Leaf, to: number, delay: number, dur: number, cover: boolean) {
    lf.tw = { from: lf.t, to, t0: this.now, delay, dur, cover };
  }
  next() {
    if (this.spread < SPREADS - 1) this.goTo(this.spread + 1);
  }
  prev() {
    if (this.spread > -1) this.goTo(this.spread - 1);
  }
  /** Open the cover with weight (called once the startup overlay has landed). */
  openCover() {
    if (this.spread === -1) this.goTo(0);
  }

  // ----- sizing -----
  resize() {
    const { host } = this.o;
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    const phone = w < 560;
    this.hw = w;
    this.hh = h;
    this.phone = phone;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.dprCap ?? (phone ? 1.5 : 2));
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const elev = THREE.MathUtils.degToRad(phone ? 55 : 42);
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const needW = phone ? 3.15 : 3.5;
    const needH = phone ? 2.3 : 2.5;
    const dW = needW / (2 * Math.tan(fov / 2) * this.camera.aspect);
    const dH = needH / (2 * Math.tan(fov / 2));
    const d = Math.max(dW, dH);
    this.camDist = d;
    this.camElev = elev;
    this.camera.updateProjectionMatrix();
    this.placeCamera();
    if (this.ready) this.frame(0);
  }
  camDist = 7;
  camElev = 0.95;
  hw = 1;
  hh = 1;
  phone = false;
  dprCap?: number;
  popGo = new Uint8Array(SPREADS);
  placeCamera() {
    const d = this.camDist;
    const e = this.camElev;
    // the camera drifts a little with the pointer, so the layers of paper slide past each other
    this.camera.position.set(this.tilt.y * 0.35, Math.sin(e) * d + 0.2 - this.tilt.x * 0.2, Math.cos(e) * d + 0.2);
    this.camera.lookAt(0, 0.22, 0.05);
  }

  // ----- loop -----
  start() {
    if (this.running || this.disposed) return;
    this.running = true;
    this.last = performance.now();
    const loop = () => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const t = performance.now();
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      this.frame(dt);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
  setActive(on: boolean) {
    if (on) this.start();
    else this.stop();
  }

  frame(dt: number) {
    if (!this.ready) return;
    this.now += dt;
    const L = this.leaves;
    let moving = false;
    // leaf tweens
    for (let i = 0; i <= 5; i++) {
      const lf = L[i];
      if (lf.tw) {
        const w = lf.tw;
        const tau = (this.now - w.t0 - w.delay) / w.dur;
        if (tau >= 0) {
          const e = w.cover ? coverEase(clamp(tau)) : easeIO(clamp(tau));
          const nt = lerp(w.from, w.to, e);
          lf.v = dt > 0 ? lf.v * 0.5 + 0.5 * ((nt - lf.t) / dt) : 0;
          lf.t = nt;
          lf.dirty = true;
          if (tau >= 1) lf.tw = null;
        }
        moving = true;
      } else if (lf.v !== 0) {
        lf.v *= 0.6;
        if (Math.abs(lf.v) < 0.01) lf.v = 0;
        lf.dirty = true;
      }
    }
    // dragged leaf
    const dr = this.drag;
    if (dr && dr.kind === "page" && dr.started) {
      moving = true;
      L[dr.leaf].dirty = true;
    }
    // fan: small lift of the pages below as the cover opens
    const c = L[0];
    this.fan = c.tw ? clamp((this.now - c.tw.t0) / c.tw.dur, 0, 1) : 0;
    this.fan = c.tw ? Math.sin(Math.PI * clamp((this.fan - 0.45) / 0.55)) * 0.06 : 0;
    if (this.fan > 0) for (let i = 1; i <= 5; i++) L[i].dirty = true;
    if (this.fan === 0 && c.tw === null) {
      // one last refresh after the fan ends handled by dirty flags above
    }
    for (let i = 0; i <= 5; i++) if (L[i].dirty || i === 0) this.setLeaf(i);
    this.layoutPositions();

    // book pose: closed three-quarter view -> open, centred on the spine
    const open = clamp(L[0].t);
    this.closedness = 1 - open;
    const po = easeIO(clamp(open * 1.15));
    this.tilt.x += (this.tilt.tx - this.tilt.x) * 0.06;
    this.tilt.y += (this.tilt.ty - this.tilt.y) * 0.06;
    this.book.position.x = -((PW + 0.05) / 2 - 0.02) * (1 - po) * 0.66;
    this.book.rotation.y = lerp(-0.5, 0, po) + this.tilt.y * 0.12;
    this.book.rotation.x = this.tilt.x * 0.06;
    this.placeCamera();
    this.book.position.z = lerp(0.05, 0, po);
    this.book.scale.setScalar(lerp(0.66, 1, po));
    this.key.position.x = -2.4 + this.tilt.y * 1.4;
    this.key.position.z = 3.2 + this.tilt.x * 1.0;

    // pop-up springs
    const settled = !moving && this.settledSpread() === this.spread && this.spread >= 0;
    for (let s = 0; s < SPREADS; s++) {
      const want = settled && s === this.spread ? 1 : 0;
      if (want === 1 && this.popAt[s] < 0) this.popAt[s] = this.now;
      if (want === 0) this.popAt[s] = -1;
      const go = want === 1 && this.now - this.popAt[s] > 0.12;
      if (go && !this.popGo[s]) this.popV[s] = -1.5; // anticipation: the paper dips before it springs up
      this.popGo[s] = go ? 1 : 0;
      const k = go ? 85 : 420;
      const cz = go ? 7.2 : 40;
      const tgt = go ? 1 : 0;
      this.popV[s] += (-(this.popO[s] - tgt) * k - this.popV[s] * cz) * dt;
      this.popO[s] += this.popV[s] * dt;
      if (!go && this.popO[s] < 0) {
        this.popO[s] = 0;
        this.popV[s] = 0;
      }
      const p = this.pops[s];
      const o = this.popO[s];
      p.group.visible = o > 0.002 || go;
      if (p.group.visible) {
        for (const l of p.layers) {
          const lo = clamp((o - l.delay * 0.8) / (1 - l.delay * 0.8), -0.25, 1.2);
          l.hinge.rotation.x = -(1 - lo) * (Math.PI / 2);
          l.hinge.visible = o > 0.004;
        }
        p.tick?.(o, this.now);
      }
    }
    this.updateVideo(settled);
    this.renderer.render(this.scene, this.camera);
    this.updateTabs();
  }

  settledSpread() {
    const L = this.leaves;
    let s = -1;
    for (let i = 0; i <= 5; i++) {
      if (L[i].t >= 0.999) s = i;
      else if (L[i].t > 0.001) return -2;
    }
    return s;
  }

  updateVideo(settled: boolean) {
    const v = this.video;
    if (!v) return;
    const s = settled ? this.spread : -1;
    if (s !== this.vidSpread) {
      if (this.vidSpread >= 0) this.filmU[this.vidSpread].uOn.value = 0;
      this.vidSpread = s;
      this.vidWant = 0;
      if (s >= 0) {
        v.currentTime = SPREAD_LIST[s].seg[0];
        v.play().catch(() => {});
      } else v.pause();
    }
    if (s >= 0) {
      const ready = v.readyState >= 3 && !v.paused && v.currentTime >= SPREAD_LIST[s].seg[0] - 0.05;
      this.vidWant += ((ready ? 1 : 0) - this.vidWant) * 0.08;
      this.filmU[s].uOn.value = this.vidWant;
    }
  }

  // ----- input -----
  hostXY(e: PointerEvent) {
    const r = this.o.host.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
  }
  /** screen x (in host px) of a book-local point */
  proj(x: number, y: number, z: number) {
    this.tmp.set(x, y, z);
    this.book.localToWorld(this.tmp);
    this.tmp.project(this.camera);
    return { x: (this.tmp.x * 0.5 + 0.5) * this.hw, y: (-this.tmp.y * 0.5 + 0.5) * this.hh };
  }
  /** index tabs: projected fore-edge anchors, handed to the DOM tabs every frame */
  tabBuf = Array.from({ length: SPREADS }, () => ({ x: 0, y: 0, a: 0, len: 0 }));
  tabsHidden = false;
  updateTabs() {
    const cb = this.o.onTabs;
    if (!cb) return;
    if (this.closedness > 0.02) {
      if (!this.tabsHidden) cb(null);
      this.tabsHidden = true;
      return;
    }
    this.tabsHidden = false;
    this.book.updateMatrixWorld();
    const y = BT + 0.012;
    const step = (PH - 0.7) / (SPREADS - 1);
    for (let i = 0; i < SPREADS; i++) {
      const z = -PH / 2 + 0.35 + i * step;
      const x0 = PW - 0.1;
      const a = this.proj(x0, y, z);
      const b = this.proj(x0 + 0.4, y, z);
      const t = this.tabBuf[i];
      t.x = a.x;
      t.y = a.y;
      t.a = Math.atan2(b.y - a.y, b.x - a.x);
      t.len = Math.hypot(b.x - a.x, b.y - a.y);
    }
    cb(this.tabBuf);
  }
  setBus(f: number) {
    const st = (this.pops[4]?.extra as { pull: { target: number } } | undefined)?.pull;
    if (st) st.target = clamp(f, 0, 1) * 2 - 1;
  }
  /** affine map (viewport px) of the cover's foil emblem box, so the startup shield can land on it exactly */
  coverEmblem() {
    this.book.updateMatrixWorld(true);
    const hr = this.o.host.getBoundingClientRect();
    const bw = PW + 0.05;
    const bh = PH + 0.1;
    const cxl = bw / 2 - 0.02;
    const W = 1024;
    const H = Math.round((W * bh) / bw);
    const mw = W * 0.5;
    const mh = (mw * 177) / 161;
    const pt = (u: number, v: number) => {
      this.tmp.set(cxl + (u - 0.5) * bw, BT / 2 + 0.001, (v - 0.5) * bh);
      this.cover.localToWorld(this.tmp);
      this.tmp.project(this.camera);
      return { x: hr.left + (this.tmp.x * 0.5 + 0.5) * hr.width, y: hr.top + (-this.tmp.y * 0.5 + 0.5) * hr.height };
    };
    const u0 = (W - mw) / 2 / W;
    const u1 = u0 + mw / W;
    const v0 = (H * 0.17) / H;
    const v1 = v0 + mh / H;
    const p00 = pt(u0, v0);
    const p10 = pt(u1, v0);
    const p01 = pt(u0, v1);
    return { a: (p10.x - p00.x) / 161, b: (p10.y - p00.y) / 161, c: (p01.x - p00.x) / 177, d: (p01.y - p00.y) / 177, e: p00.x, f: p00.y };
  }
  pageQuads() {
    const y = BT + 0.05;
    const q = (x0: number, x1: number) => [this.proj(x0, y, -PH / 2), this.proj(x1, y, -PH / 2), this.proj(x1, y, PH / 2), this.proj(x0, y, PH / 2)];
    return { R: q(0, PW), L: q(-PW, 0) };
  }
  inQuad(p: { x: number; y: number }, q: { x: number; y: number }[]) {
    let inside = false;
    for (let i = 0, j = 3; i < 4; j = i++) {
      if (q[i].y > p.y !== q[j].y > p.y && p.x < ((q[j].x - q[i].x) * (p.y - q[i].y)) / (q[j].y - q[i].y) + q[i].x) inside = !inside;
    }
    return inside;
  }

  bindEvents() {
    const el = this.renderer.domElement.parentElement!;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    const busX = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, this.camera);
      this.book.updateMatrixWorld();
      plane.set(new THREE.Vector3(0, 1, 0).transformDirection(this.book.matrixWorld), 0);
      this.tmp.set(0, BT + 0.08, 0).applyMatrix4(this.book.matrixWorld);
      plane.constant = -plane.normal.dot(this.tmp);
      if (!ray.ray.intersectPlane(plane, hit)) return null;
      return this.book.worldToLocal(hit).x;
    };
    const down = (e: PointerEvent) => {
      if (this.spread < -1 || e.button > 0) return;
      const p = this.hostXY(e);
      // the bus pull-tab
      if (this.spread === 4 && this.popO[4] > 0.5) {
        const r = el.getBoundingClientRect();
        ndc.set((p.x / r.width) * 2 - 1, -(p.y / r.height) * 2 + 1);
        ray.setFromCamera(ndc, this.camera);
        const st = (this.pops[4].extra as { pull: { hit: THREE.Mesh } }).pull;
        if (ray.intersectObject(st.hit, false).length) {
          this.drag = { kind: "bus" };
          el.setPointerCapture(e.pointerId);
          const x = busX(e);
          if (x != null) (this.pops[4].extra as { pull: { target: number } }).pull.target = clamp(x / 0.86, -1.0, 1.0);
          e.preventDefault();
          return;
        }
      }
      if (this.spread < 0) return;
      const qs = this.pageQuads();
      const onR = this.inQuad(p, qs.R);
      const onL = this.inQuad(p, qs.L);
      if (!onR && !onL) return;
      const wpx = Math.abs(qs.R[1].x - qs.R[0].x) || 300;
      this.drag = { kind: "page", sx: p.x, sy: p.y, leaf: -1, dir: onR ? 1 : -1, started: false, px: p.x, lastX: p.x, vx: 0, w: wpx };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const p = this.hostXY(e);
      this.tilt.tx = (p.x / p.w - 0.5) * 2;
      this.tilt.ty = (p.x / p.w - 0.5) * 2;
      this.tilt.tx = -((p.y / p.h - 0.5) * 2);
      const d = this.drag;
      if (!d) {
        if (e.pointerType === "mouse" && this.spread >= 0) {
          const qs = this.pageQuads();
          const h = this.inQuad(p, qs.R) || this.inQuad(p, qs.L);
          if (h !== this.hoverPage) {
            this.hoverPage = h;
            el.style.cursor = h ? "grab" : "";
          }
        }
        return;
      }
      if (d.kind === "bus") {
        const x = busX(e);
        const st = (this.pops[4].extra as { pull: { target: number } }).pull;
        if (x != null) st.target = clamp(x / 0.86, -1.0, 1.0);
        return;
      }
      const dx = p.x - d.sx;
      const dy = p.y - d.sy;
      if (!d.started) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
        // swipe or drag left = forward, right = back (either page)
        const dir: 1 | -1 = dx < 0 ? 1 : -1;
        const leaf = dir > 0 ? this.spread + 1 : this.spread;
        if ((dir > 0 && this.spread >= SPREADS - 1) || (dir < 0 && this.spread < 0) || (dir < 0 && leaf < 0)) {
          this.drag = null;
          return;
        }
        d.dir = dir;
        d.leaf = leaf;
        d.started = true;
        d.sx = p.x;
        this.leaves[leaf].tw = null;
        el.style.cursor = "grabbing";
        this.o.host.dispatchEvent(new CustomEvent("book-drag", { detail: true }));
      }
      const prog = clamp(Math.abs(p.x - d.sx) / (d.w * 1.5));
      const lf = this.leaves[d.leaf];
      const t = d.dir > 0 ? prog : 1 - prog;
      const dt = Math.max(0.001, 1 / 60);
      lf.v = lf.v * 0.6 + 0.4 * ((t - lf.t) / dt);
      lf.t = t;
      lf.dirty = true;
      d.vx = p.x - d.lastX;
      d.lastX = p.x;
    };
    const up = (e: PointerEvent) => {
      const d = this.drag;
      this.drag = null;
      el.style.cursor = this.hoverPage ? "grab" : "";
      if (!d || d.kind === "bus") return;
      const p = this.hostXY(e);
      if (!d.started) {
        // a click on the outer part of a page turns it
        const qs = this.pageQuads();
        if (Math.abs(p.x - d.sx) < 6 && Math.abs(p.y - d.sy) < 6) {
          if (d.dir > 0 && this.inQuad(p, qs.R) && p.x > qs.R[1].x - (qs.R[1].x - qs.R[0].x) * 0.35) this.next();
          else if (d.dir < 0 && this.inQuad(p, qs.L) && p.x < qs.L[0].x + (qs.L[1].x - qs.L[0].x) * 0.35) this.prev();
        }
        return;
      }
      this.o.host.dispatchEvent(new CustomEvent("book-drag", { detail: false }));
      const lf = this.leaves[d.leaf];
      const flick = d.vx * -d.dir > 6;
      const back = d.vx * d.dir > 6;
      const complete = flick || (!back && (d.dir > 0 ? lf.t > 0.45 : lf.t < 0.55));
      const to = d.dir > 0 ? (complete ? 1 : 0) : complete ? 0 : 1;
      this.tween(lf, to, 0, 0.6, false);
      const newSpread = d.dir > 0 ? (complete ? d.leaf : this.spread) : complete ? this.spread - 1 : this.spread;
      if (newSpread !== this.spread) {
        this.spread = newSpread;
        this.o.onSpread(newSpread);
      }
    };
    const leave = () => {
      this.tilt.tx = 0;
      this.tilt.ty = 0;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", leave);
    this.disposers.push(() => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerleave", leave);
    });
  }

  /** screen rect (viewport px) of the foil shield on the closed cover, for the startup overlay to land on. */
  coverRect() {
    this.book.updateMatrixWorld(true);
    const hr = this.o.host.getBoundingClientRect();
    const bw = PW + 0.05;
    const bh = PH + 0.1;
    const cxl = bw / 2 - 0.02;
    const pt = (u: number, v: number) => {
      this.tmp.set(cxl + (u - 0.5) * bw, BT / 2 + 0.01, (v - 0.5) * bh);
      this.cover.localToWorld(this.tmp);
      this.tmp.project(this.camera);
      return { x: hr.left + (this.tmp.x * 0.5 + 0.5) * hr.width, y: hr.top + (-this.tmp.y * 0.5 + 0.5) * hr.height };
    };
    const W = 1024;
    const H = Math.round((W * bh) / bw);
    const mw = W * 0.5;
    const mh = (mw * 177) / 161;
    const top = pt(0.5, (H * 0.17) / H);
    const bot = pt(0.5, (H * 0.17 + mh) / H);
    const l = pt(0.25, (H * 0.17 + mh / 2) / H);
    const r = pt(0.75, (H * 0.17 + mh / 2) / H);
    return { left: Math.min(l.x, r.x), top: Math.min(top.y, bot.y), width: Math.abs(r.x - l.x), height: Math.abs(bot.y - top.y), cx: (l.x + r.x) / 2, cy: (top.y + bot.y) / 2 };
  }

  snapshot(type = "image/webp") {
    this.frame(0);
    return this.renderer.domElement.toDataURL(type, 0.92);
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.leaves.forEach((l) => l.geo.dispose());
    this.textures.forEach((t) => t.dispose());
    this.vtex?.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[];
        (Array.isArray(mat) ? mat : [mat]).forEach((x) => x.dispose());
      }
    });
    this.disposers.forEach((d) => d());
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
  }
}

export { LEAVES };
