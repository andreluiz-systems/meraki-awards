import { useEffect, useRef } from 'react'

// Globo de bingo: bolinhas douradas e marfim jogadas por jatos de ar, com colisão entre elas.
// Coordenadas normalizadas: o globo tem raio 1 e o centro fica em (0, 0). O eixo y cresce para baixo.

const N = 22
const BR = 0.17 // raio de cada bolinha
const TONES = [
  ['#fff4de', '#f0d27a', '#b8923a'],
  ['#ffffff', '#f3e9cf', '#c9bb98'],
  ['#f7e3a6', '#d8b24a', '#8a6a1f'],
]

export default function BingoGlobe({ running, max }) {
  const canvasRef = useRef(null)
  const runRef = useRef(running)

  useEffect(() => {
    runRef.current = running
  }, [running])

  useEffect(() => {
    const canvas = canvasRef.current
    const g = canvas.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    let raf = 0
    let prev = performance.now()

    function resize() {
      const size = canvas.clientWidth
      canvas.width = Math.round(size * dpr)
      canvas.height = Math.round(size * dpr)
    }
    resize()
    window.addEventListener('resize', resize)

    const balls = Array.from({ length: N }, (_, i) => {
      const a = Math.random() * Math.PI * 2
      const d = Math.sqrt(Math.random()) * 0.7
      return {
        x: Math.cos(a) * d,
        y: Math.abs(Math.sin(a)) * d * 0.6 + 0.1,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        n: 1 + Math.floor(Math.random() * max),
        tone: i % 3,
      }
    })

    function step(dt) {
      const blow = runRef.current
      for (const b of balls) {
        b.vy += 2.6 * dt // gravidade
        if (blow) {
          // Jatos de ar na metade de baixo jogam as bolas para cima, com um giro leve.
          if (b.y > -0.2) {
            b.vy -= (10 + Math.random() * 10) * dt
            b.vx += (Math.random() - 0.5) * 14 * dt
          }
          b.vx -= b.y * 1.2 * dt
          b.vy += b.x * 1.2 * dt
        } else {
          b.vx *= 0.995
          b.vy *= 0.998
        }
        const speed = Math.hypot(b.vx, b.vy)
        if (speed > 3.4) {
          b.vx *= 3.4 / speed
          b.vy *= 3.4 / speed
        }
        b.x += b.vx * dt
        b.y += b.vy * dt

        // Parede do globo.
        const d = Math.hypot(b.x, b.y)
        const limit = 1 - BR
        if (d > limit) {
          const nx = b.x / d
          const ny = b.y / d
          b.x = nx * limit
          b.y = ny * limit
          const vn = b.vx * nx + b.vy * ny
          if (vn > 0) {
            b.vx -= 1.8 * vn * nx
            b.vy -= 1.8 * vn * ny
          }
        }
      }

      // Colisão entre bolinhas (massas iguais).
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i]
          const b = balls[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const d = Math.hypot(dx, dy)
          const min = 2 * BR
          if (d > 0 && d < min) {
            const nx = dx / d
            const ny = dy / d
            const push = (min - d) / 2
            a.x -= nx * push
            a.y -= ny * push
            b.x += nx * push
            b.y += ny * push
            const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
            if (rv < 0) {
              const imp = (-(1 + 0.85) * rv) / 2
              a.vx -= imp * nx
              a.vy -= imp * ny
              b.vx += imp * nx
              b.vy += imp * ny
            }
          }
        }
      }
    }

    function draw() {
      const R = canvas.width / 2
      const r = BR * R
      g.clearRect(0, 0, canvas.width, canvas.height)
      for (const b of balls) {
        const x = R + b.x * R
        const y = R + b.y * R
        const [c0, c1, c2] = TONES[b.tone]
        const grad = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
        grad.addColorStop(0, c0)
        grad.addColorStop(0.5, c1)
        grad.addColorStop(1, c2)
        g.fillStyle = grad
        g.beginPath()
        g.arc(x, y, r, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = 'rgba(255, 250, 236, 0.94)'
        g.beginPath()
        g.arc(x, y, r * 0.6, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = '#1c1608'
        g.font = `600 ${Math.round(r * 0.62)}px "Playfair Display", Georgia, serif`
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(String(b.n), x, y + r * 0.04)
      }
    }

    function frame(now) {
      const dt = Math.min(0.033, (now - prev) / 1000)
      prev = now
      step(dt / 2)
      step(dt / 2)
      draw()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [max])

  return <canvas ref={canvasRef} className="bingo-canvas" aria-hidden="true" />
}
