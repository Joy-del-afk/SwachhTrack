// Puts the 3D model together, moves the camera and the truck, and reports clicks.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { binLevel, isOpen } from '../city.js'
import { statusOf } from '../complaints.js'
import { DEPOT } from '../data.js'
import { pointAt } from '../routing.js'
import { makeGround, SCALE, strip, stripGeometry } from './ground.js'
import { makeBin, makeDepot, makePin, makeTruck } from './models.js'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Starts the model inside `box`. Throws if the browser has no 3D graphics.
 * `labels` is an element for text that floats above the model, `progress()` says how far the truck has driven.
 */
export function startCity(box, labels, net, { onPick, progress, view }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  box.append(renderer.domElement)

  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight('#f4fbff', '#a9cbb8', 1.5))
  const sun = new THREE.DirectionalLight('#fff0d6', 2.35)
  sun.position.set(-85, 80, 25)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 1, far: 260 })
  sun.shadow.bias = -0.0012
  sun.shadow.radius = 2
  scene.add(sun)

  const camera = new THREE.PerspectiveCamera(24, 1, 5, 700)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.enableZoom = false
  controls.screenSpacePanning = false
  controls.minPolarAngle = 0.35
  controls.maxPolarAngle = 1.2
  controls.minDistance = 45
  controls.maxDistance = 420
  // A finger can still scroll the page up and down. Moving sideways turns the model.
  renderer.domElement.style.touchAction = 'pan-y'

  const at = (place) => {
    const [x, y] = net.toXY(place)
    return new THREE.Vector3(x * SCALE, 0, -y * SCALE)
  }
  const depotAt = at(DEPOT)
  let ground = null
  const things = new THREE.Group()
  const route = new THREE.Group()
  scene.add(things, route)
  const depot = makeDepot()
  depot.position.copy(depotAt)
  scene.add(depot)

  const truck = makeTruck()
  const under = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0b4a35', transparent: true, opacity: 0.2, depthWrite: false }))
  under.scale.set(1.5, 1, 0.75)
  under.position.y = 0.02
  truck.add(under)
  truck.scale.setScalar(view.size * 1.05)
  truck.visible = false
  scene.add(truck)

  // Rings that spread out from serious reports nobody has started on.
  const rings = []
  let floating = []
  let plan = null
  let driven = null
  let dirty = true
  let stopped = false

  function clear(group) {
    group.traverse((o) => o.isMesh && o.userData.own && o.geometry.dispose())
    group.clear()
  }

  function update({ complaints, bins, plan: nextPlan, places, selectedId, texts }) {
    const open = complaints.filter(isOpen)
    if (!ground) {
      const clearFor = [{ ...depotAt, radius: 2.6 }, ...bins.map((b) => ({ ...at(b), radius: 1.5 * view.size })), ...open.map((c) => ({ ...at(c), radius: 0.8 * view.size }))]
      ground = makeGround(net.geo, clearFor)
      scene.add(ground)
    }
    clear(things)
    rings.length = 0
    floating = []
    labels.replaceChildren()
    const label = (position, text, className, { id, title } = {}) => {
      const element = document.createElement(id ? 'button' : 'span')
      element.className = `city-label ${className}`
      element.textContent = text
      if (id) {
        element.title = title
        element.setAttribute('aria-label', title)
        element.addEventListener('click', () => onPick(id))
      }
      labels.append(element)
      floating.push({ element, position })
    }
    for (const bin of bins) {
      const level = binLevel(bin.fill)
      const model = makeBin(bin.fill, level)
      model.position.copy(at(bin))
      model.scale.setScalar(view.size * (bin.id === selectedId ? 1.3 : 1))
      model.rotation.y = -0.5
      model.traverse((o) => { o.userData.pick = bin.id })
      things.add(model)
      label(model.position.clone().setY(4.4 * view.size), `${bin.fill}%`, `bin-${level}${bin.id === selectedId ? ' selected' : ''}`, { id: bin.id, title: texts.bin(bin) })
    }
    for (const report of open) {
      const model = makePin(statusOf(report), report.severity)
      model.position.copy(at(report))
      model.scale.multiplyScalar(view.size * (report.id === selectedId ? 1.35 : 1))
      model.traverse((o) => { o.userData.pick = report.id })
      things.add(model)
      if (report.severity === 'high' && statusOf(report) === 'pending') {
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d97706', transparent: true, depthWrite: false }))
        ring.position.copy(model.position).setY(0.14)
        things.add(ring)
        rings.push(ring)
      }
    }
    for (const place of places) label(at(place).add(new THREE.Vector3(-0.6, 0, 3.2)), place.name, 'place')
    label(depotAt.clone().setY(4.4), texts.depot, 'depot')

    plan = nextPlan
    clear(route)
    driven = null
    truck.visible = Boolean(plan)
    if (plan) {
      const points = plan.points.map(([x, y]) => [x * SCALE, -y * SCALE])
      const ribbon = (width, y, mat, overlap) => {
        const mesh = new THREE.Mesh(stripGeometry(strip(points, width, y, [], overlap)), mat)
        mesh.userData.own = true
        route.add(mesh)
        return mesh
      }
      ribbon(1.05, 0.2, new THREE.MeshBasicMaterial({ color: '#ffffff' }))
      ribbon(0.66, 0.24, new THREE.MeshBasicMaterial({ color: '#067a55' }))
      // Drawn again, faintly and over everything, so buildings never hide the way.
      const ghost = ribbon(0.5, 0.24, new THREE.MeshBasicMaterial({ color: '#067a55', transparent: true, opacity: 0.35, depthTest: false, depthWrite: false }), 0)
      ghost.renderOrder = 2
      driven = ribbon(0.68, 0.28, new THREE.MeshBasicMaterial({ color: '#9db8ac' }))
      plan.stops.forEach((stop, i) => label(at(stop).add(new THREE.Vector3(-0.5, 0, 1.3 * view.size)), String(i + 1), 'stop'))
    }
    renderer.shadowMap.needsUpdate = true
    dirty = true
  }

  // Camera: looks from the south-west, starts further away and comes closer once.
  const target = new THREE.Vector3(view.x, 0, view.z)
  const direction = new THREE.Vector3(-0.46, 0.72, 0.9).normalize()
  let distance = view.distance
  let arriving = still() ? 1 : 0
  function setCamera(d) {
    controls.target.copy(target)
    camera.position.copy(target).addScaledVector(direction, d)
    controls.update()
  }
  setCamera(distance)

  function resize() {
    const { clientWidth: width, clientHeight: height } = box
    if (!width || !height) return
    renderer.setSize(width, height)
    camera.aspect = width / height
    // Wide screens have text on the left, so the model moves to the right.
    const shift = width > 900 ? view.shift * width : 0
    camera.setViewOffset(width, height, -shift, 0, width, height)
    // Narrow screens see less, so the camera moves back a little.
    distance = view.distance * (width < 700 ? 1.12 : 1)
    if (arriving === 1 && !touched) setCamera(distance)
    dirty = true
  }
  let touched = false
  controls.addEventListener('start', () => { touched = true })
  controls.addEventListener('change', () => { dirty = true })
  const sizes = new ResizeObserver(resize)
  sizes.observe(box)
  resize()

  // Clicks, but not the end of a drag
  const ray = new THREE.Raycaster()
  let down = [0, 0]
  const hit = (event) => {
    const { left, top, width, height } = renderer.domElement.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2(((event.clientX - left) / width) * 2 - 1, 1 - ((event.clientY - top) / height) * 2), camera)
    return ray.intersectObjects(things.children, true).find((h) => h.object.userData.pick)?.object.userData.pick
  }
  renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY] })
  renderer.domElement.addEventListener('click', (e) => {
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) onPick(hit(e) ?? null)
  })
  renderer.domElement.addEventListener('pointermove', (e) => { if (!e.buttons) renderer.domElement.style.cursor = hit(e) ? 'pointer' : 'grab' })

  let visible = true
  const watcher = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; dirty = true })
  watcher.observe(box)

  const spot = new THREE.Vector3()
  let heading = null
  let before = performance.now()
  let lastProgress = -1
  function frame(now) {
    if (stopped) return
    requestAnimationFrame(frame)
    const passed = Math.min(0.1, (now - before) / 1000)
    before = now
    if (!visible || document.hidden) return
    if (arriving < 1 && ground) {
      arriving = touched ? 1 : Math.min(1, arriving + passed / 2.4)
      if (!touched) setCamera(distance * (1 + 0.55 * (1 - arriving) ** 3))
      dirty = true
    }
    controls.update()
    if (plan) {
      const metres = progress(now)
      if (metres !== lastProgress) {
        lastProgress = metres
        dirty = true
        const p = pointAt(plan, metres)
        truck.position.set(p.x * SCALE, 0.26, -p.y * SCALE)
        // Turn smoothly, always the short way round
        const turn = heading === null ? 0 : Math.atan2(Math.sin(p.angle - heading), Math.cos(p.angle - heading))
        heading = heading === null ? p.angle : heading + turn * Math.min(1, passed * 9)
        truck.rotation.y = heading
      }
      if (driven) driven.geometry.setDrawRange(0, Math.max(0, plan.along.findIndex((d) => d >= metres)) * 6)
    }
    if (rings.length && !still()) {
      const t = (now / 1900) % 1
      for (const ring of rings) {
        ring.scale.setScalar(1 + t * 2.6)
        ring.material.opacity = 0.75 * (1 - t)
      }
      dirty = true
    }
    if (!dirty) return
    dirty = false
    renderer.render(scene, camera)
    const { clientWidth: width, clientHeight: height } = box
    for (const { element, position } of floating) {
      spot.copy(position).project(camera)
      const shown = Math.abs(spot.x) < 1.05 && Math.abs(spot.y) < 1.05
      element.style.visibility = shown ? 'visible' : 'hidden'
      if (shown) element.style.transform = `translate(-50%, -50%) translate(${((spot.x + 1) / 2) * width}px, ${((1 - spot.y) / 2) * height}px)`
    }
  }
  requestAnimationFrame(frame)

  return {
    update,
    zoom(factor) {
      touched = true
      const away = camera.position.clone().sub(controls.target)
      away.setLength(THREE.MathUtils.clamp(away.length() * factor, controls.minDistance, controls.maxDistance))
      camera.position.copy(controls.target).add(away)
      dirty = true
    },
    stop() {
      stopped = true
      sizes.disconnect()
      watcher.disconnect()
      controls.dispose()
      scene.traverse((o) => { o.geometry?.dispose(); o.material && [o.material].flat().forEach((m) => m.dispose()) })
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
