import { useEffect, useRef } from 'react'

type ShapeKind = 'ocean' | 'sphere' | 'torus' | 'cube' | 'diamond' | 'helix'

interface Vec3 {
  x: number
  y: number
  z: number
}

interface Particle {
  x: number
  y: number
  z: number
  col: number
  row: number
  speed: number
  jitter: number
}

const COLS = 56
const ROWS = 40
const COUNT = COLS * ROWS
const SPACING = 44

const SHAPES: ShapeKind[] = ['ocean', 'sphere', 'torus', 'cube', 'diamond', 'helix']

/** Gera posições 3D fixas para cada objeto geométrico */
function buildShapeTargets(kind: Exclude<ShapeKind, 'ocean'>): Vec3[] {
  const targets: Vec3[] = new Array(COUNT)

  if (kind === 'sphere') {
    // Esfera de Fibonacci (distribuição uniforme de pixels)
    const radius = 520
    const goldenAngle = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < COUNT; i++) {
      const yNorm = 1 - (i / (COUNT - 1)) * 2
      const r = Math.sqrt(Math.max(0, 1 - yNorm * yNorm))
      const theta = goldenAngle * i
      targets[i] = {
        x: Math.cos(theta) * r * radius,
        y: yNorm * radius,
        z: Math.sin(theta) * r * radius,
      }
    }
    return targets
  }

  if (kind === 'torus') {
    // Torus (rosquinha 3D)
    const majorR = 450
    const minorR = 165
    for (let i = 0; i < COUNT; i++) {
      const u = ((i % COLS) / COLS) * Math.PI * 2
      const v = (Math.floor(i / COLS) / ROWS) * Math.PI * 2
      const ring = majorR + minorR * Math.cos(v)
      targets[i] = {
        x: ring * Math.cos(u),
        y: minorR * Math.sin(v),
        z: ring * Math.sin(u),
      }
    }
    return targets
  }

  if (kind === 'cube') {
    // Cubo 3D (pixels distribuídos nas 6 faces)
    const half = 365
    const perFace = Math.ceil(COUNT / 6)
    const side = Math.ceil(Math.sqrt(perFace))
    for (let i = 0; i < COUNT; i++) {
      const face = Math.floor(i / perFace) % 6
      const local = i % perFace
      const gx = ((local % side) / Math.max(1, side - 1)) * 2 - 1
      const gy = (Math.floor(local / side) / Math.max(1, side - 1)) * 2 - 1
      const a = gx * half
      const b = gy * half

      if (face === 0) targets[i] = { x: a, y: b, z: half }
      else if (face === 1) targets[i] = { x: a, y: b, z: -half }
      else if (face === 2) targets[i] = { x: half, y: a, z: b }
      else if (face === 3) targets[i] = { x: -half, y: a, z: b }
      else if (face === 4) targets[i] = { x: a, y: half, z: b }
      else targets[i] = { x: a, y: -half, z: b }
    }
    return targets
  }

  if (kind === 'diamond') {
    // Diamante / Octaedro 3D (duas pirâmides unidas)
    const size = 540
    const goldenAngle = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < COUNT; i++) {
      const yNorm = 1 - (i / (COUNT - 1)) * 2
      const theta = goldenAngle * i * 1.3
      const radiusAtY = (1 - Math.abs(yNorm)) * size * 0.85
      // Deixa o contorno mais facetado (4 lados)
      const angleSnap = Math.cos(theta)
      const sinSnap = Math.sin(theta)
      const l1 = Math.abs(angleSnap) + Math.abs(sinSnap) || 1
      targets[i] = {
        x: (angleSnap / l1) * radiusAtY,
        y: yNorm * size,
        z: (sinSnap / l1) * radiusAtY,
      }
    }
    return targets
  }

  // Hélice dupla / DNA 3D
  const radius = 340
  const heightSpan = 880
  for (let i = 0; i < COUNT; i++) {
    const strand = i % 2
    const progress = i / COUNT
    const angle = progress * Math.PI * 10 + strand * Math.PI
    const jitterR = ((i * 17) % 19) - 9
    targets[i] = {
      x: Math.cos(angle) * (radius + jitterR),
      y: (progress - 0.5) * heightSpan,
      z: Math.sin(angle) * (radius + jitterR),
    }
  }
  return targets
}

function getOceanPoint(col: number, row: number, t: number): Vec3 {
  const x = (col - (COLS - 1) / 2) * SPACING
  const z = (row - (ROWS - 1) / 2) * SPACING + 160
  const wave1 = Math.sin(col * 0.24 + t * 1.45 + row * 0.16) * 32
  const wave2 = Math.cos(col * 0.13 - t * 0.95 + row * 0.25) * 20
  const wave3 = Math.sin((col + row) * 0.19 + t * 2.1) * 10
  // Positivo em y fica abaixo do horizonte
  const y = 170 - (wave1 + wave2 + wave3)
  return { x, y, z }
}

function pickRandomNextShape(current: ShapeKind): ShapeKind {
  // Se estiver em um objeto, tem chance de voltar para o mar ou ir para outro objeto
  const candidates = SHAPES.filter((s) => s !== current)
  return candidates[Math.floor(Math.random() * candidates.length)]
}

export function PixelOceanBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId = 0
    let width = window.innerWidth
    let height = window.innerHeight

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const handleMouseMove = (event: MouseEvent) => {
      mouse.targetX = (event.clientX / width - 0.5) * 2
      mouse.targetY = (event.clientY / height - 0.5) * 2
    }

    const handleMouseLeave = () => {
      mouse.targetX = 0
      mouse.targetY = 0
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseleave', handleMouseLeave)

    // Pré-calcula as coordenadas 3D de todos os objetos
    const shapeCache: Record<Exclude<ShapeKind, 'ocean'>, Vec3[]> = {
      sphere: buildShapeTargets('sphere'),
      torus: buildShapeTargets('torus'),
      cube: buildShapeTargets('cube'),
      diamond: buildShapeTargets('diamond'),
      helix: buildShapeTargets('helix'),
    }

    // Inicializa partículas na posição do mar de pixels
    const particles: Particle[] = new Array(COUNT)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = r * COLS + c
        const p = getOceanPoint(c, r, 0)
        particles[idx] = {
          x: p.x,
          y: p.y,
          z: p.z,
          col: c,
          row: r,
          // Velocidades ligeiramente diferentes criam efeito de enxame fluido na transição
          speed: 0.032 + ((idx * 37) % 100) * 0.00038,
          jitter: ((idx * 53) % 100) / 100,
        }
      }
    }

    // Começa no mar e alterna para formas aleatórias a cada ~5.5 segundos
    let currentShape: ShapeKind = 'ocean'
    let lastSwitchTime = performance.now()
    const SHAPE_DURATION_MS = 5500

    // Buffer para ordenação de profundidade (painter's algorithm)
    const renderList: {
      sx: number
      sy: number
      z: number
      size: number
      energy: number
      depthFade: number
    }[] = []

    const drawFrame = (now: number) => {
      const t = now * 0.0014

      if (!prefersReducedMotion && now - lastSwitchTime > SHAPE_DURATION_MS) {
        currentShape = pickRandomNextShape(currentShape)
        lastSwitchTime = now
      }

      mouse.x += (mouse.targetX - mouse.x) * 0.05
      mouse.y += (mouse.targetY - mouse.y) * 0.05

      // Fundo degradê noturno
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height)
      bgGrad.addColorStop(0, '#030712')
      bgGrad.addColorStop(0.5, '#071426')
      bgGrad.addColorStop(1, '#091e3a')
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, width, height)

      // Brilho central atrás do objeto/mar
      const glow = ctx.createRadialGradient(
        width * 0.5 + mouse.x * 70,
        height * 0.48 + mouse.y * 30,
        15,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.58,
      )
      glow.addColorStop(0, 'rgba(37, 99, 235, 0.26)')
      glow.addColorStop(0.5, 'rgba(14, 165, 233, 0.08)')
      glow.addColorStop(1, 'rgba(3, 7, 18, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, width, height)

      const fov = Math.min(width, height) * 0.92
      const cameraZ = 980
      const rotY = t * 0.55 + mouse.x * 0.65
      const rotX = Math.sin(t * 0.35) * 0.25 + mouse.y * 0.4
      const cosY = Math.cos(rotY)
      const sinY = Math.sin(rotY)
      const cosX = Math.cos(rotX)
      const sinX = Math.sin(rotX)

      renderList.length = 0

      for (let i = 0; i < COUNT; i++) {
        const p = particles[i]
        let tx: number
        let ty: number
        let tz: number

        if (currentShape === 'ocean') {
          const ocean = getOceanPoint(p.col, p.row, t)
          // Leve inclinação com o mouse
          tx = ocean.x - mouse.x * 90
          ty = ocean.y + mouse.y * 28
          tz = ocean.z
        } else {
          const base = shapeCache[currentShape][i]
          // Respiração suave nas partículas do objeto 3D
          const pulse = 1 + Math.sin(t * 2 + p.jitter * Math.PI * 2) * 0.035
          const bx = base.x * pulse
          const by = base.y * pulse
          const bz = base.z * pulse

          // Rotação 3D no eixo Y e depois no eixo X
          const rx = bx * cosY - bz * sinY
          const rz1 = bx * sinY + bz * cosY
          const ry = by * cosX - rz1 * sinX
          const rz = by * sinX + rz1 * cosX

          tx = rx
          ty = ry
          tz = rz
        }

        // Interpola suavemente da posição atual para o alvo (morphing)
        if (prefersReducedMotion) {
          p.x = tx
          p.y = ty
          p.z = tz
        } else {
          p.x += (tx - p.x) * p.speed
          p.y += (ty - p.y) * p.speed
          p.z += (tz - p.z) * p.speed
        }

        const depth = p.z + cameraZ
        if (depth < 120) continue

        const scale = fov / depth
        const sx = width * 0.5 + p.x * scale
        const sy = height * 0.5 + p.y * scale

        if (sx < -24 || sx > width + 24 || sy < -24 || sy > height + 24) {
          continue
        }

        // Profundidade normalizada (mais perto = mais brilhante e maior)
        const depthFade = Math.max(0.14, Math.min(1, 1.38 - depth / 1950))
        // Energia/destaque pela altura (no mar destaca cristas; nos objetos destaca topo/frente)
        const energy = Math.max(0, Math.min(1, 0.55 - p.y / 680 + (depthFade - 0.5) * 0.45))
        const size = Math.max(1.8, scale * (5.8 + energy * 3.8))

        renderList.push({ sx, sy, z: depth, size, energy, depthFade })
      }

      // Desenha os pixels mais distantes primeiro
      renderList.sort((a, b) => b.z - a.z)

      for (let i = 0; i < renderList.length; i++) {
        const item = renderList[i]
        const r = Math.round(18 + item.energy * 75)
        const g = Math.round(78 + item.energy * 155)
        const b = Math.round(178 + item.energy * 77)
        const alpha = Math.min(1, item.depthFade * (0.3 + item.energy * 0.7))

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`
        const half = item.size / 2
        ctx.fillRect(
          Math.round(item.sx - half),
          Math.round(item.sy - half),
          Math.ceil(item.size),
          Math.ceil(item.size),
        )

        // Brilho luminoso nos pontos de maior destaque
        if (item.energy > 0.76 && item.depthFade > 0.35) {
          ctx.fillStyle = `rgba(186, 230, 253, ${(alpha * 0.7).toFixed(3)})`
          const spark = Math.max(1, Math.ceil(item.size * 0.42))
          ctx.fillRect(
            Math.round(item.sx - spark / 2),
            Math.round(item.sy - spark / 2),
            spark,
            spark,
          )
        }
      }

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(drawFrame)
      }
    }

    animationFrameId = window.requestAnimationFrame(drawFrame)

    return () => {
      window.cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseleave', handleMouseLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pixel-ocean-canvas"
    />
  )
}
