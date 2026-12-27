/* Zen Wellness Studio: the real-time 3D pool, stones and linen.
   ZenScene(canvas, {mode:'story'|'linen', lite}) returns {P, resize, start, stop}.
   P holds the values that scrolling animates, each from 0 to 1. */
window.ZenScene = function (canvas, opt) {
  const T = window.THREE, lite = !!opt.lite, story = opt.mode !== 'linen';
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  let dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.4 : 1.75);

  const scene = new T.Scene();
  scene.fog = new T.Fog('#ddd3c1', 13, 30);
  scene.background = new T.Color('#ddd3c1');
  const cam = new T.PerspectiveCamera(36, 1, 0.1, 60);
  const P = { stack: 0, breathe: 0, linen: 0, back: 0, heat: 0, dawn: 0,
    cx: .1, cy: 1.55, cz: 7.4, tx: 0, ty: 1.0, tz: 0 };
  if (!story) Object.assign(P, { stack: 1, linen: 1, heat: 1 });

  /* ---------- procedural textures ---------- */
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function noiseTex(size, layers, lo, hi, rep) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), out = new Float32Array(size * size);
    for (const [n, amp] of layers) {
      const lat = Float32Array.from({ length: n * n }, rnd);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const u = x / size * n, v = y / size * n, i = u | 0, j = v | 0;
        let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        const L = (p, q) => lat[(q % n) * n + (p % n)];
        out[y * size + x] += amp * ((L(i, j) * (1 - a) + L(i + 1, j) * a) * (1 - b) + (L(i, j + 1) * (1 - a) + L(i + 1, j + 1) * a) * b);
      }
    }
    const im = g.createImageData(size, size);
    for (let i = 0; i < out.length; i++) {
      const k = lo + (hi - lo) * out[i];
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = k; im.data[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; return t;
  }
  function weaveTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = '#777'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const over = (x + y) % 2, k = 130 + rnd() * 90 | 0;
      g.fillStyle = `rgb(${k},${k},${k})`;
      over ? g.fillRect(x * 8, y * 8 + 1, 8, 5 + rnd() * 2) : g.fillRect(x * 8 + 1, y * 8, 5 + rnd() * 2, 8);
    }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(40, 27); t.anisotropy = 8; return t;
  }
  const basalt = noiseTex(lite ? 256 : 512, [[6, .3], [24, .25], [90, .25], [200, .2]], 60, 255, 1);
  const plaster = noiseTex(256, [[4, .45], [14, .3], [60, .25]], 90, 230, .22);

  /* ---------- image-based light: a small softbox room ---------- */
  {
    const room = new T.Scene(), box = new T.BoxGeometry(1, 1, 1);
    const add = (c, i, s, p) => { const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.scale.set(...s); m.position.set(...p); room.add(m); };
    add('#b9ad99', .42, [20, 12, 20], [0, 3, 0]);
    add('#fff1d8', 7, [.2, 5, 7], [-9, 5, 1]);
    add('#e9f0e6', 3, [8, .2, 5], [2, 8.8, 0]);
    add('#ffe2b5', 3, [6, 4, .2], [0, 4, -9]);
    add('#33453a', .35, [20, .2, 20], [0, -2.8, 0]);
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(room, .03).texture; scene.environmentIntensity = .62;
    pm.dispose();
  }

  /* ---------- lights ---------- */
  const sun = new T.DirectionalLight('#ffe9c8', 3.1);
  sun.position.set(-5.5, 6.5, 5.5); sun.castShadow = true;
  sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 15, top: 11, bottom: -6, near: .5, far: 34 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  const rim = new T.DirectionalLight('#ffc98a', .5); rim.position.set(1, 3, -8); scene.add(rim);
  scene.add(new T.HemisphereLight('#f4efe2', '#5c6b5c', .45));

  /* ---------- architecture: plaster wall with a round opening ---------- */
  const GATE = 2.35, GY = 2.15;
  {
    const s = new T.Shape(); s.moveTo(-18, -2); s.lineTo(26, -2); s.lineTo(26, 34); s.lineTo(-18, 34); s.closePath();
    const h = new T.Path(); h.absarc(0, GY, GATE, 0, Math.PI * 2, true); s.holes.push(h);
    const g = new T.ExtrudeGeometry(s, { depth: .55, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 72 });
    const wall = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#d9cdb8', roughness: .95, bumpMap: plaster, bumpScale: 1.6 }));
    wall.position.z = -4.6; wall.receiveShadow = true; scene.add(wall);
  }
  const sky = new T.Mesh(new T.PlaneGeometry(40, 20), new T.ShaderMaterial({
    uniforms: { dawn: { value: 0 }, t: { value: 0 } },
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float dawn,t;
      float hill(float x,float s){return sin(x*.55+s)*.35+sin(x*1.3+s*2.)*.13+sin(x*3.1+s)*.04;}
      void main(){
        vec3 lo=mix(vec3(.86,.83,.72),vec3(.95,.50,.20),dawn),hi=mix(vec3(.60,.68,.62),vec3(.62,.58,.44),dawn);
        float y=p.y; vec3 c=mix(lo,hi,smoothstep(-.5,5.,y));
        vec2 sp=vec2(0.,mix(-1.6,2.0,dawn)); float d=length(p-sp);
        c+=vec3(1.,.68,.32)*exp(-d*.62)*(.18+.75*dawn);
        c=mix(c,vec3(1.9,1.25,.55),smoothstep(1.52,1.48,d)*(.25+.75*dawn));
        c=mix(c,mix(vec3(.60,.66,.58),vec3(.60,.40,.22),dawn),smoothstep(.02,-.02,y-(.55+hill(p.x,1.))));
        c=mix(c,mix(vec3(.38,.47,.40),vec3(.26,.25,.15),dawn),smoothstep(.02,-.02,y-(-.05+hill(p.x*.8,4.))));
        c=mix(c,lo,.45*smoothstep(1.,-1.2,y));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  sky.position.set(0, GY - .9, -11); scene.add(sky);

  /* ---------- stones ---------- */
  const stoneMat = new T.MeshPhysicalMaterial({ color: '#2c322f', roughness: .74, roughnessMap: basalt, bumpMap: basalt, bumpScale: 1.1, clearcoat: .22, clearcoatRoughness: .42 });
  function stone(rx, ry, rz, s) {
    const g = new T.SphereGeometry(1, lite ? 56 : 96, lite ? 36 : 64); g.rotateZ(Math.PI / 2);
    const a = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      const k = 1 + .055 * Math.sin(v.x * 2.1 + s) + .045 * Math.sin(v.z * 2.7 + s * 2) + .025 * Math.sin((v.x + v.z) * 4 + s * 3) + .012 * Math.sin(v.y * 6 + v.x * 5 + s);
      const y = Math.sign(v.y) * Math.pow(Math.abs(v.y), .86);
      a.setXYZ(i, v.x * k * rx, y * ry * (1 + .05 * Math.sin(v.x * 3 + s)), v.z * k * rz);
    }
    g.computeVertexNormals();
    /* sphere seam: average the duplicated edge normals */
    const n = g.attributes.normal, W = (lite ? 56 : 96) + 1, H = lite ? 36 : 64, p = new T.Vector3(), q = new T.Vector3();
    for (let j = 0; j <= H; j++) { const l = j * W, r = l + W - 1; p.fromBufferAttribute(n, l).add(q.fromBufferAttribute(n, r)).normalize(); n.setXYZ(l, p.x, p.y, p.z); n.setXYZ(r, p.x, p.y, p.z); }
    const m = new T.Mesh(g, stoneMat); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
  }
  const LX = 7.4, LY = .62;                      /* centre and height of the linen table */
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const main = [
    { m: stone(1.08, .36, .82, 1.3), rest: V(-1.05, .12, 1.0), stack: V(0, .26, 0), linen: V(LX - 1.25, LY + .37, -.1), r: [.1, -.5, .02, .35] },
    { m: stone(.74, .27, .6, 4.1), rest: V(.95, .1, 1.55), stack: V(.05, .86, 0), linen: V(LX + .78, LY + .285, -.62), r: [.05, .9, -.03, -.3] },
    { m: stone(.45, .2, .38, 2.2), rest: V(1.95, .07, .5), stack: V(-.02, 1.31, .01), linen: V(LX + .5, LY + .215, .72), r: [-.08, .3, .03, .6] }];
  const table = new T.Group(); scene.add(table);
  const linenOnly = [[.32, .15, .27, LX + 1.55, .5, 5], [.24, .12, .2, LX - .35, 1.22, 8]].map(([a, b, c, x, z, s]) => { const m = stone(a, b, c, s); m.position.set(x, LY + b, z); m.rotation.y = s; table.add(m); return m; });
  const extra = [];
  [[1.55, .3, .54, .24], [2.3, .8, .44, .2], [2.82, 1.4, .34, .16], [3.15, 2.0, .24, .12]].forEach(([x, z, r, h], i) => [-1, 1].forEach(sd => {
    const m = stone(r * (sd > 0 ? 1.06 : 1), h, r * .82, i * 2.3 + sd * 1.7 + 5); m.rotation.y = sd * (.5 + i * .3);
    extra.push({ m, x: x * sd, z, y: h * .55, d: i * .13 + (sd > 0 ? .05 : 0) });
  }));

  /* ---------- linen table ---------- */
  {
    const wood = new T.MeshStandardMaterial({ color: '#b08e66', roughness: .7, bumpMap: plaster, bumpScale: .6 });
    const top = new T.Mesh(new T.BoxGeometry(6.6, 1.5, 4.1), wood); top.position.set(LX, LY - .78, .15); top.receiveShadow = top.castShadow = true; table.add(top);
    const g = new T.PlaneGeometry(7.4, 4.9, 190, 130); g.rotateX(-Math.PI / 2); const a = g.attributes.position, hx = 3.32, hz = 2.07;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i), z = a.getZ(i);
      const ex = Math.max(0, Math.abs(x) - hx), ez = Math.max(0, Math.abs(z) - hz);
      let y = .012 + .02 * Math.max(0, Math.sin(x * 1.7 + z * 2.3 + Math.sin(z * 1.8) * 1.4)) ** 6 + .012 * Math.sin(x * 3.1 - z * 1.1) * Math.sin(z * 2.2);
      y += (.085 * Math.exp(-((x * .5 + z - 1.35) ** 2) * 45) + .05 * Math.exp(-((x * .42 + z - 1.72) ** 2) * 70)) * (.6 + .4 * Math.sin(x * 1.3)) + .06 * Math.exp(-((x * .8 - z - 1.75) ** 2) * 50);
      if (ex) { x = Math.sign(x) * (hx + .04 + .018 * Math.sin(z * 4.3 + 1)); y -= ex; }
      if (ez) { z = Math.sign(z) * (hz + .04 + .018 * Math.sin(x * 3.7) + .01 * Math.sin(x * 9.1)); y -= ez; }
      a.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    const cloth = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#e8dfce', roughness: .96, bumpMap: weaveTex(), bumpScale: 1.3, side: T.DoubleSide }));
    cloth.position.set(LX, LY - .03, .15); cloth.receiveShadow = true; table.add(cloth);
  }

  /* ---------- branch ---------- */
  const branch = new T.Group();
  {
    const bark = new T.MeshStandardMaterial({ color: '#5a4a38', roughness: .95 });
    const curves = [[[5.4, 4.6, -.6], [3.9, 4.0, -.4], [2.7, 3.55, -.2], [1.7, 3.35, .1], [.95, 2.95, .2]], [[3.2, 3.75, -.3], [2.7, 3.1, .1], [2.2, 2.65, .3]], [[4.1, 4.1, -.4], [3.6, 3.3, .1], [3.35, 2.7, .2]], [[2.2, 3.45, 0], [1.6, 3.85, -.2], [1.05, 3.95, -.3]]].map(c => new T.CatmullRomCurve3(c.map(p => V(...p))));
    curves.forEach((c, i) => { const m = new T.Mesh(new T.TubeGeometry(c, 40, i ? .018 : .04, 7), bark); branch.add(m); });
    const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.09, .08, .1, .26, 0, .44); s.bezierCurveTo(-.1, .26, -.09, .08, 0, 0);
    const g = new T.ShapeGeometry(s, 10), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getX(i) ** 2 * 5 - a.getY(i) ** 2 * .35); g.computeVertexNormals();
    const N = 74, L = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: '#ffffff', roughness: .6, side: T.DoubleSide }), N), o = new T.Object3D(), col = new T.Color();
    for (let i = 0; i < N; i++) {
      const c = curves[i % 4 === 0 ? 0 : i % 4], u = .12 + .88 * rnd(); c.getPoint(u, o.position);
      o.rotation.set(-1.9 + rnd() * 1.5, rnd() * 6.3, (rnd() - .5) * 2.4); o.scale.setScalar(.75 + rnd() * .6); o.updateMatrix(); L.setMatrixAt(i, o.matrix);
      L.setColorAt(i, col.set(['#6d8268', '#879b85', '#4f6a4e', '#93a37c'][i % 4]));
    }
    branch.add(L); scene.add(branch);
  }

  /* ---------- reflective pool ---------- */
  const sh = {
    name: 'ZenPool',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, t: { value: 0 }, br: { value: 0 }, dawn: { value: 0 }, cur: { value: new T.Vector3(0, 0, 0) } },
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 w;void main(){vUv=textureMatrix*vec4(position,1.);vec4 k=modelMatrix*vec4(position,1.);w=k.xyz;gl_Position=projectionMatrix*viewMatrix*k;}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 color,cur;uniform float t,br,dawn;varying vec4 vUv;varying vec3 w;
      float h(vec2 p){
        float a=sin(p.x*2.3+t*.5+sin(p.y*1.7+t*.3))*.012+sin(p.y*3.7-t*.6+p.x*1.2)*.009+sin((p.x+p.y)*7.1+t*.9)*.0025;
        float r=length(p),breath=sin(t*.62831);
        a+=br*.052*sin(r*8.5-breath*5.5)*smoothstep(.55,1.2,r)*exp(-max(r-1.2,0.)*.34);
        a+=(1.-br)*.008*sin(r*13.-t*1.6)*exp(-r*.75);
        float q=length(p-cur.xy);a+=cur.z*.03*sin(q*17.-t*6.)*exp(-q*2.1);
        return a;}
      float cau(vec2 p){float c=0.;for(int i=0;i<3;i++){p+=vec2(sin(p.y*1.9+t*.35),cos(p.x*1.7-t*.3))*.55;c+=1./(1.+22.*abs(sin(p.x*1.6+p.y*1.1)));p*=1.35;}return c*.33;}
      void main(){
        vec2 e=vec2(.02,0.),p=w.xz;
        vec2 g=vec2(h(p+e.xy)-h(p-e.xy),h(p+e.yx)-h(p-e.yx))/.04;
        vec3 n=normalize(vec3(-g.x,1.,-g.y)),v=normalize(cameraPosition-w);
        vec4 uv=vUv;uv.xy+=n.xz*vec2(.28,.42)*uv.w*.35;
        vec3 refl=texture2DProj(tDiffuse,uv).rgb;
        float f=.16+.84*pow(1.-max(dot(n,v),0.),2.4);
        vec3 bed=mix(vec3(.105,.155,.125),vec3(.19,.17,.11),dawn);
        bed*=.75+.5*sin(p.x*5.+sin(p.y*7.))*sin(p.y*6.)*.2;
        bed+=cau(p+n.xz*1.5)*mix(vec3(.13,.14,.10),vec3(.24,.15,.06),dawn);
        vec3 c=mix(bed,refl*vec3(.95,.97,.93),clamp(f*1.05,0.,.94));
        vec3 l=normalize(vec3(-.45,.55,-.55));
        c+=vec3(1.,.86,.62)*pow(max(dot(reflect(-l,n),v),0.),180.)*.3;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` };
  const pool = new T.Reflector(new T.PlaneGeometry(44, 17), { textureWidth: lite ? 384 : 900, textureHeight: lite ? 384 : 620, clipBias: .002, shader: sh, multisample: lite ? 0 : 4 });
  pool.rotation.x = -Math.PI / 2; pool.position.set(3, 0, 3.8); scene.add(pool);
  const W = pool.material.uniforms;

  /* ---------- drifting light motes ---------- */
  const NP = lite ? 70 : 190, base = new Float32Array(NP * 3), pg = new T.BufferGeometry();
  for (let i = 0; i < NP; i++) base.set([(rnd() - .5) * 15 + 2.5, rnd() * 3.6 + .1, (rnd() - .5) * 7 + .6], i * 3);
  pg.setAttribute('position', new T.BufferAttribute(base.slice(), 3));
  const motes = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 1 }, o: { value: .4 } },
    vertexShader: 'uniform float px;varying float a;void main(){vec4 m=modelViewMatrix*vec4(position,1.);a=.35+.65*fract(position.y*7.31);gl_PointSize=px*(9.+8.*a)/-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float o;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.95,.82,smoothstep(.5,.05,d)*o*a);}' }));
  scene.add(motes);

  /* ---------- heat shimmer pass (desktop) ---------- */
  const post = !lite, rt = post && new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
  const quad = post && new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false,
    uniforms: { s: { value: rt.texture }, t: { value: 0 }, heat: { value: 0 }, c: { value: new T.Vector2(.5, .5) }, asp: { value: 1 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D s;uniform float t,heat,asp;uniform vec2 c;varying vec2 u;
      void main(){vec2 d=(u-c)*vec2(asp,1.);d.y-=.06;float m=heat*exp(-dot(d,d)*9.)*smoothstep(-.28,.12,d.y);
        vec2 o=vec2(sin(u.y*46.-t*2.6+sin(u.x*22.+t)*1.4),cos(u.y*31.-t*2.1+u.x*17.))*.0019*m;
        vec3 k=texture2D(s,u+o).rgb;vec2 q=u-.5;k*=1.-dot(q,q)*.28;gl_FragColor=vec4(k,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  const qs = post && new T.Scene(); if (post) qs.add(quad);
  const qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /* ---------- interaction ---------- */
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 }, ray = new T.Raycaster(), plane = new T.Plane(V(0, 1, 0), 0), hit = V(0, 0, 0);
  const orbit = { a: .25, e: .5, ta: .25, te: .5 };
  if (story) {
    canvas.parentElement.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width * 2 - 1; mouse.y = 1 - (e.clientY - r.top) / r.height * 2;
      ray.setFromCamera(mouse, cam); if (ray.ray.intersectPlane(plane, hit)) { W.cur.value.x = hit.x; W.cur.value.y = hit.z; W.cur.value.z = Math.min(1, W.cur.value.z + .12); }
    }, { passive: true });
  } else {
    let on = null; const lim = () => { orbit.te = Math.max(.22, Math.min(1.15, orbit.te)); orbit.ta = Math.max(-1, Math.min(1.1, orbit.ta)); };
    canvas.addEventListener('pointerdown', e => { on = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (!on) return; orbit.ta -= (e.clientX - on[0]) * .006; orbit.te += (e.clientY - on[1]) * .004; on = [e.clientX, e.clientY]; lim(); });
    ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => on = null));
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k) { e.preventDefault(); orbit.ta += k[0]; orbit.te += k[1]; lim(); } });
  }

  /* ---------- frame ---------- */
  const ease = x => x * x * (3 - 2 * x), clamp = x => Math.max(0, Math.min(1, x)), tmp = V(0, 0, 0), look = V(0, 0, 0);
  function pose(t) {
    main.forEach((o, i) => {
      const s = ease(clamp(P.stack * 1.5 - i * .25)), l = ease(clamp(P.linen * 1.3 - (2 - i) * .15)), b = ease(clamp(P.back * 1.3 - i * .15));
      const p = o.m.position.copy(o.rest).lerp(o.stack, s); p.y += Math.sin(s * Math.PI) * (.35 + i * .45);
      const go = l * (1 - b); p.lerp(o.linen, go); p.y += Math.sin(go * Math.PI) * (1.0 + (i * .35));
      const calm = 1 - s, [rx, ry, rz, rl] = o.r;
      o.m.rotation.set(rx * calm + Math.sin(s * Math.PI) * .18 * (i - 1), ry * calm + go * rl * 2 + s * .15 * i, rz + Math.sin(go * Math.PI) * .25);
    });
    extra.forEach(o => { const k = ease(clamp(P.dawn * 1.55 - o.d)); o.m.visible = k > .001; o.m.position.set(o.x, -.5 + (o.y + .5) * k, o.z); o.m.scale.setScalar(.6 + .4 * k); });
    const away = 1 - ease(clamp(P.linen * 2.2)) + ease(clamp(P.back * 1.2)); table.position.x = away * 7; table.visible = away < .98;
    const warm = P.linen * (1 - P.back);
    sun.color.setRGB(1, .87 - .1 * warm - .1 * P.dawn, .70 - .17 * warm - .24 * P.dawn);
    sun.intensity = 3.1 + .35 * warm - .6 * P.dawn;
    sun.position.x = -5.5 + P.stack * 1.2 + warm * 3.2; sun.target.position.x = warm * 6;
    rim.intensity = .5 + 2.6 * P.dawn; rim.color.setRGB(1, .74 - .05 * P.dawn, .48);
    scene.environmentIntensity = .62 - .1 * warm;
    branch.rotation.z = Math.sin(t * .5) * .006; branch.rotation.x = Math.sin(t * .37) * .005;
    sky.material.uniforms.dawn.value = W.dawn.value = P.dawn; W.br.value = P.breathe; W.t.value = t; W.cur.value.z *= .965;
    const a = pg.attributes.position.array, br = Math.sin(t * .62831) * P.breathe;
    for (let i = 0; i < NP; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], k = 1 + br * .14 / (1 + Math.hypot(x, z) * .25);
      a[i * 3] = x * k + Math.sin(t * .13 + i) * .25; a[i * 3 + 1] = y + Math.sin(t * .21 + i * 1.7) * .16 + br * .1; a[i * 3 + 2] = z * k + Math.cos(t * .11 + i) * .2;
    }
    pg.attributes.position.needsUpdate = true; motes.material.uniforms.o.value = .28 + .25 * P.breathe + .15 * P.dawn;
    mouse.sx += (mouse.x - mouse.sx) * .04; mouse.sy += (mouse.y - mouse.sy) * .04;
    if (story) { cam.position.set(P.cx + mouse.sx * .22 + Math.sin(t * .2) * .04, P.cy + mouse.sy * .1, P.cz); look.set(P.tx, P.ty, P.tz); }
    else { orbit.a += (orbit.ta + Math.sin(t * .15) * .12 - orbit.a) * .06; orbit.e += (orbit.te - orbit.e) * .06; const R = cam.aspect < 1 ? 6.4 : 5.0; look.set(LX + .1, LY + .1, .2); cam.position.set(look.x + Math.sin(orbit.a) * Math.cos(orbit.e) * R, look.y + Math.sin(orbit.e) * R, look.z + Math.cos(orbit.a) * Math.cos(orbit.e) * R); }
    cam.lookAt(look);
  }
  function draw(t) {
    pose(t);
    if (!post) return renderer.render(scene, cam);
    const u = quad.material.uniforms; u.t.value = t; u.heat.value = P.heat; cam.updateMatrixWorld(); tmp.set(LX, LY + .3, .1).project(cam); u.c.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5);
    renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(qs, qc);
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.fov = w / h < .8 ? 50 : w / h < 1.3 ? 42 : 36;
    /* leave room for the copy: scene sits right on wide screens, high on narrow ones */
    if (story) w > 900 ? cam.setViewOffset(w, h, -w * .17, 0, w, h) : cam.setViewOffset(w, h, 0, h * .17, w, h);
    cam.updateProjectionMatrix(); motes.material.uniforms.px.value = dpr * h / 420;
    if (post) { rt.setSize(w * dpr | 0, h * dpr | 0); quad.material.uniforms.asp.value = w / h; }
  }
  let run = false, id = 0, last = 0, clock = 0, slow = 0, n = 0;
  function loop(now) {
    if (!run) return; id = requestAnimationFrame(loop);
    const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; clock += dt; draw(clock);
    /* step resolution down on devices that cannot keep up */
    slow += dt; if (++n === 50) { if (slow / n > .03 && dpr > .75) { dpr = Math.max(.75, dpr * .8); resize(); } slow = n = 0; }
  }
  resize(); pose(0);
  return { P, resize, draw, renderer, start() { if (!run) { run = true; last = performance.now(); id = requestAnimationFrame(loop); } }, stop() { run = false; cancelAnimationFrame(id); } };
};

/* A transparent sheet of water over the lower-right of the hero. It bends the film behind it. */
window.ZenWater = function (canvas, video, host) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 u;uniform sampler2D s;uniform float t,asp,tex;uniform vec4 map;uniform vec3 m[5];
    float h(vec2 p){float a=sin(p.x*7.+t*.7+sin(p.y*5.+t*.4)*1.3)*.5+sin(p.y*11.-t*.8+p.x*4.)*.32+sin((p.x*1.3+p.y)*17.+t*1.1)*.12;
      for(int i=0;i<5;i++){float d=length(p-m[i].xy),g=m[i].z;a+=sin(d*46.-g*9.)*exp(-d*5.)*exp(-g*1.5)*step(.001,g)*1.6;}return a;}
    void main(){vec2 p=vec2(u.x*asp,u.y),e=vec2(.006,0.);
      vec2 g=vec2(h(p+e.xy)-h(p-e.xy),h(p+e.yx)-h(p-e.yx))/.012;
      float edge=(1.-u.x)*.9+u.y*1.05+h(p*.55)*.035;
      float a=smoothstep(.98,.62,edge);
      float rim=smoothstep(.90,.80,edge)*smoothstep(.70,.80,edge);
      vec3 n=normalize(vec3(-g*.055,1.));
      vec2 q=map.xy+(u+n.xy*.085)*map.zw;
      vec3 c=texture2D(s,vec2(q.x,1.-q.y)).rgb;
      float sp=pow(max(dot(n,normalize(vec3(-.35,.55,.8))),0.),46.);
      float ca=pow(max(0.,1.-abs(g.x*.09+g.y*.06)),9.)*.10;
      vec3 li=vec3(1.,.95,.84)*(sp*.42+ca*.6+rim*.10);
      float k=a*tex;
      gl_FragColor=vec4((c*vec3(.93,1.,.96)*k)+li*a,k+(1.-tex)*0.);
    }`));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
  const U = n => gl.getUniformLocation(pr, n), ut = U('t'), ua = U('asp'), ux = U('tex'), um = U('map'), ud = U('m');
  const drops = new Float32Array(15); let di = 0, lastDrop = 0, tex = 0, blocked = false, run = false, last = 0, clock = 0;
  host.addEventListener('pointermove', e => {
    const now = performance.now(); if (now - lastDrop < 170) return; const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
    if (x < 0 || y > 1 || x > 1 || y < 0) return; lastDrop = now; drops.set([x * r.width / r.height, y, .01], di * 3); di = (di + 1) % 5;
  }, { passive: true });
  function frame(now) {
    if (!run) return; requestAnimationFrame(frame); if (now - last < 32) return; const dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt;
    const c = canvas.getBoundingClientRect(), v = video.getBoundingClientRect(); if (!c.width) return;
    const w = c.width | 0, h = c.height | 0; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    if (!blocked && video.readyState > 1) try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); tex = 1; } catch (_) { blocked = true; }
    /* where this canvas sits inside the object-fit:cover video, in texture units */
    const vw = video.videoWidth || 16, vh = video.videoHeight || 9, k = Math.max(v.width / vw, v.height / vh), W = vw * k, H = vh * k, ox = (v.width - W) / 2, oy = (v.height - H) / 2;
    for (let i = 2; i < 15; i += 3) if (drops[i]) drops[i] += dt;
    gl.uniform4f(um, (c.left - v.left - ox) / W, 1 - (c.bottom - v.top - oy) / H, c.width / W, c.height / H);
    gl.uniform1f(ut, clock); gl.uniform1f(ua, w / h); gl.uniform1f(ux, tex); gl.uniform3fv(ud, drops); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { start() { if (!run) { run = true; last = performance.now(); requestAnimationFrame(frame); } }, stop() { run = false; } };
};
