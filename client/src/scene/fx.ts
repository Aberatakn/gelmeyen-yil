/** Kar yağışı, ayak izleri, kartopları, duman, gökyüzü ve son görüntü işleme. */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { glowTex, snowMat, sph } from './mat.ts';

export type Quality = 'low' | 'medium' | 'high';

export class Snowfall {
  points: THREE.Points; private u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uMap: { value: glowTex() }, uScale: { value: 600 }, uFrozen: { value: 0 } }; frozen = false;
  constructor(n: number) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 44; p[i * 3 + 1] = Math.random() * 18; p[i * 3 + 2] = Math.random() * 40; s[i * 2] = Math.random(); s[i * 2 + 1] = Math.random() * 6.28; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2));
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: `uniform float uT,uScale; uniform vec3 uC; attribute vec2 aS; varying float vA;
        void main(){ vec3 b=vec3(44.,18.,40.), v=vec3(.55+sin(aS.y)*.35,-(1.1+aS.x*1.3),.2); vec3 q=position+v*uT; q.x+=sin(uT*1.1+aS.y)*.45; q.z+=cos(uT*.8+aS.y*2.)*.4;
        vec3 o=uC-b*.5; q=mod(q-o,b)+o; vec4 mv=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv; float d=-mv.z; gl_PointSize=min(26.,(.055+aS.x*.085)*uScale/d); vA=smoothstep(1.,5.,d)*(.45+aS.x*.5)*smoothstep(0.,1.5,q.y-o.y)*smoothstep(0.,2.,o.y+18.-q.y); }`,
      fragmentShader: `uniform sampler2D uMap; varying float vA; void main(){ float a=texture2D(uMap,gl_PointCoord).a; gl_FragColor=vec4(vec3(.93,.97,1.)*1.15,smoothstep(.08,.5,a)*vA); }` });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false;
  }
  update(dt: number, center: THREE.Vector3, px: number) { if (!this.frozen) this.u.uT.value += dt; this.u.uC.value.set(center.x, Math.max(6, center.y + 6), center.z - 2); this.u.uScale.value = px; }
}

export class Footprints {
  mesh: THREE.InstancedMesh; private i = 0; private last = new Map<string, { x: number; z: number; s: number }>(); private o = new THREE.Object3D();
  constructor(n = 700) { const g = new THREE.CircleGeometry(0.1, 10); g.rotateX(-Math.PI / 2); g.scale(0.75, 1, 1.35); this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#50739b', transparent: true, opacity: 0.33, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), n); this.o.scale.setScalar(0); this.o.updateMatrix(); for (let k = 0; k < n; k++) this.mesh.setMatrixAt(k, this.o.matrix); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; }
  put(x: number, y: number, z: number, a: number, s = 1) { this.o.position.set(x, y + 0.025, z); this.o.rotation.set(0, a, 0); this.o.scale.setScalar(s); this.o.updateMatrix(); this.mesh.setMatrixAt(this.i, this.o.matrix); this.i = (this.i + 1) % this.mesh.count; this.mesh.instanceMatrix.needsUpdate = true; }
  step(id: string, x: number, y: number, z: number, a: number) { const l = this.last.get(id); if (l && Math.hypot(l.x - x, l.z - z) < 0.42) return; const s = l ? -l.s : 1; this.last.set(id, { x, z, s }); this.put(x + Math.cos(a) * 0.12 * s, y, z - Math.sin(a) * 0.12 * s, a); }
}

interface Bit { o: THREE.Object3D; v: THREE.Vector3; t: number; life: number; grav: number; s: number }
export class Bits {
  group = new THREE.Group(); private bits: Bit[] = []; private g = sph(0.12, 10); private smokeM = new THREE.SpriteMaterial({ map: glowTex(), color: '#a7b4c9', transparent: true, opacity: 0.13, depthWrite: false }); private ring: { m: THREE.Mesh; t: number }[] = [];
  puff(x: number, y: number, z: number, n = 12, sc = 1) { for (let i = 0; i < n; i++) { const o = new THREE.Mesh(this.g, snowMat); const a = Math.random() * 6.28, u = Math.random(); o.position.set(x, y, z); o.castShadow = true; this.add(o, new THREE.Vector3(Math.cos(a) * (1 + u * 2), 1.5 + Math.random() * 2.6, Math.sin(a) * (1 + u * 2)), 0.55 + u * 0.4, 9, (0.35 + u * 0.75) * sc); } }
  smoke(p: THREE.Vector3) { const o = new THREE.Sprite(this.smokeM); o.position.copy(p); this.add(o, new THREE.Vector3(0.28, 0.75, -0.05), 4.5, 0, 0.5); }
  ball(x: number, y: number, z: number, dx: number, dz: number, big: boolean) { const o = new THREE.Mesh(this.g, snowMat); o.castShadow = true; o.position.set(x, y, z); this.add(o, new THREE.Vector3(dx * 13.75, 2.4, dz * 13.75), 0.8, 7.5, big ? 2.6 : 1.25); return o; }
  wave(x: number, z: number, color: string) { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.3, z); this.group.add(m); this.ring.push({ m, t: 0 }); }
  private add(o: THREE.Object3D, v: THREE.Vector3, life: number, grav: number, s: number) { o.scale.setScalar(s); this.group.add(o); this.bits.push({ o, v, t: 0, life, grav, s }); }
  kill(o: THREE.Object3D) { const b = this.bits.find(q => q.o === o); if (b) b.t = b.life; }
  update(dt: number) {
    this.bits = this.bits.filter(b => { b.t += dt; b.v.y -= b.grav * dt; b.o.position.addScaledVector(b.v, dt); const k = b.t / b.life; if (b.grav) { if (b.o.position.y < 0.05) b.o.position.y = 0.05; if (b.grav > 8) b.o.scale.setScalar(b.s * (1 - k * k)); } else b.o.scale.setScalar(b.s + k * 2.6 * Math.max(0.05, 1 - k)); if (k >= 1) { this.group.remove(b.o); return false; } return true; });
    this.ring = this.ring.filter(r => { r.t += dt; r.m.scale.setScalar(1 + r.t * 9); (r.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.8 - r.t); if (r.t > 0.8) { this.group.remove(r.m); r.m.geometry.dispose(); (r.m.material as THREE.Material).dispose(); return false; } return true; });
  }
}

export function sky() {
  const u = { uT: { value: 0 }, uF: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(190, 40, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform float uT,uF; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float y=max(vD.y,0.); vec3 c=mix(vec3(.10,.19,.34),vec3(.012,.03,.085),smoothstep(0.,.55,y)); c+=vec3(.20,.13,.12)*exp(-y*14.)*.7;
      vec2 p=vD.xz/(vD.y+.28); vec2 g=p*46.; vec2 id=floor(g); float s=h(id); float d=length(fract(g)-.5); c+=vec3(.9,.95,1.)*step(.955,s)*smoothstep(.22,.0,d)*(.6+.4*sin(uT*2.+s*80.))*smoothstep(.02,.25,y)*1.3;
      float a=0.; for(int i=0;i<3;i++){ float fi=float(i); float w=p.y*1.5+fi*.75+n(vec2(p.x*1.6+uT*.05,fi*3.))*1.5+.7; a+=exp(-w*w*7.)*(.35+.65*n(vec2(p.x*9.+uT*.22,fi*5.))); } vec3 ac=mix(vec3(.12,.85,.6),vec3(.45,.3,.9),smoothstep(.12,.6,y)); c+=ac*a*.42*smoothstep(.04,.3,y);
      vec3 md=normalize(vec3(-.45,.42,-.78)); float mo=dot(vD,md); c+=vec3(1.,.96,.86)*(smoothstep(.9982,.9987,mo)*1.6+pow(max(mo,0.),220.)*.4+pow(max(mo,0.),18.)*.08); gl_FragColor=vec4(c,1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; return { mesh: m, update(t: number, frozen: boolean) { u.uF.value = frozen ? 1 : 0; if (!frozen) u.uT.value = t; } };
}

/** Renk, vinyet ve hafif minyatür (tilt-shift) bulanıklığı. */
const Grade = {
  uniforms: { tDiffuse: { value: null }, uFrozen: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uTilt: { value: 1 }, uFlash: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uFrozen,uTilt,uFlash; uniform vec2 uRes; varying vec2 vUv;
    void main(){ float f=smoothstep(.27,.62,abs(vUv.y-.47))*uTilt; vec3 c=texture2D(tDiffuse,vUv).rgb; if(f>.01){ vec2 px=f*1.9/uRes*(uRes.y/900.); float w=1.; for(int i=0;i<12;i++){ float a=float(i)*2.399963; float r=sqrt(float(i)+.6)*1.05; c+=min(texture2D(tDiffuse,vUv+vec2(cos(a),sin(a))*r*px).rgb,vec3(4.)); w+=1.; } c/=w; }
      float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(c,c*vec3(.93,.98,1.09),smoothstep(.35,0.,l)*.6); c=mix(vec3(l),c,1.12); vec3 cold=mix(vec3(l),c,.62)*vec3(.80,.98,1.16); c=mix(c,cold,uFrozen*.8);
      vec2 q=vUv-.5; c*=1.-dot(q,q)*.62; c+=vec3(.7,.92,1.)*uFlash; gl_FragColor=vec4(c,1.); }`,
};
export class Post {
  composer: EffectComposer; private bloom: UnrealBloomPass; private grade: ShaderPass; private ao: GTAOPass | null = null;
  constructor(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, q: Quality) {
    const size = r.getDrawingBufferSize(new THREE.Vector2()), rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: q === 'low' ? 0 : 4 });
    this.composer = new EffectComposer(r, rt); this.composer.addPass(new RenderPass(scene, cam));
    if (q === 'high') { this.ao = new GTAOPass(scene, cam, size.x, size.y); this.ao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1, rings: 2, samples: 12 }); this.ao.blendIntensity = 0.9;
      // Parıltılar ve saydam yüzeyler derinlik/normal geçişine girmesin; yoksa karanlık kutu olarak görünür.
      const ao = this.ao as unknown as { overrideVisibility(): void; _visibilityCache: Map<THREE.Object3D, boolean> };
      ao.overrideVisibility = function () { scene.traverse(o => { this._visibilityCache.set(o, o.visible); const m = (o as THREE.Mesh).material as THREE.Material | undefined; if ((o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite || (m && !Array.isArray(m) && (m.transparent || m.side === THREE.BackSide))) o.visible = false; }); }; this.composer.addPass(this.ao); }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.42, 0.7, 0.92); this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(Grade); this.grade.uniforms.uTilt.value = q === 'low' ? 0 : 1; this.composer.addPass(this.grade); this.composer.addPass(new OutputPass());
  }
  resize(w: number, h: number, dpr: number) { this.composer.setPixelRatio(dpr); this.composer.setSize(w, h); this.ao?.setSize(Math.round(w * dpr * 0.5), Math.round(h * dpr * 0.5)); this.grade.uniforms.uRes.value.set(w * dpr, h * dpr); }
  set(frozen: number, flash: number, tilt = 1) { if (this.ao || this.grade.uniforms.uTilt.value) this.grade.uniforms.uTilt.value = Math.max(0.001, tilt); this.grade.uniforms.uFrozen.value = frozen; this.grade.uniforms.uFlash.value = flash; }
  render(dt: number) { this.composer.render(dt); }
}
