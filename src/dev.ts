/** Workbench for looking at one baked miniature. dev.html?m=lm/table-mountain&az=0&el=12&dist=12&aim=1.3&spin=0
 *  az: the side you look FROM, in degrees (0 north, 90 east). el: height angle. No az = the file's own viewFrom. */
import * as THREE from 'three'
import { fetchMini, makeLight, makeMini } from './world/mini'
import { Post } from './world/post'
const q = new URLSearchParams(location.search), n = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d)
const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }); document.body.append(r.domElement)
r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 500), light = makeLight(), post = new Post(r, 4)
scene.background = new THREE.Color('#0a1830')
const d = await fetchMini(import.meta.env.BASE_URL + (q.get('m') ?? 'lm/table-mountain') + '.bin'), m = makeMini(d, light); scene.add(m.group)
const ground = new THREE.Mesh(new THREE.SphereGeometry(100, 128, 96), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p; void main(){ float a=length(p.xz); vec3 c=mix(vec3(.012,.035,.045),vec3(.02,.05,.09),smoothstep(3.,30.,a)); gl_FragColor=vec4(c,1.);}' })); ground.position.y = -100; if (!q.has('noground')) scene.add(ground)
const H = d.head.meta, az0 = n('az', H.viewFrom), dist = n('dist', Math.max(H.radius * 2.6, H.height * 3)), aim = n('aim', H.height * 0.42), el = n('el', 10) * Math.PI / 180
light.uMoonDir.value.set(Math.sin((az0 - 50) * Math.PI / 180) * 0.6, 0.75, -Math.cos((az0 - 50) * Math.PI / 180) * 0.6).normalize()
const size = () => { r.setSize(innerWidth, innerHeight); const p = r.getPixelRatio(); post.setSize(innerWidth * p, innerHeight * p); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() }; size(); addEventListener('resize', size)
let f = 0
const loop = (t: number) => {
  const a = (az0 + n('spin', 0) * t / 1000) * Math.PI / 180, wide = Math.max(1, 0.95 / cam.aspect * 0.8), D = dist * wide
  cam.position.set(Math.sin(a) * Math.cos(el) * D, aim + Math.sin(el) * D, -Math.cos(a) * Math.cos(el) * D); cam.lookAt(0, aim, 0)
  light.uTime.value = t / 1000; post.focus.set(D, 0.05, 1); r.info.reset(); post.render(scene, cam, t / 1000)
  document.title = `calls ${r.info.render.calls} tris ${r.info.render.triangles}`; if (++f === 5) document.body.dataset.ready = '1'; requestAnimationFrame(loop)
}; requestAnimationFrame(loop)
