// Confete dourado em canvas, sem biblioteca externa.
const COLORS = ['#D8B24A', '#F0D27A', '#FFF4DE', '#B8923A', '#E8C766']

export function createConfetti(canvas) {
  const g = canvas.getContext('2d')
  let particles = []
  let raf = 0

  function resize() {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
  }
  resize()
  window.addEventListener('resize', resize)

  function frame() {
    g.clearRect(0, 0, canvas.width, canvas.height)
    particles = particles.filter((p) => p.y < canvas.height + 40 && p.life > 0)
    for (const p of particles) {
      p.vy += 0.12
      p.vx *= 0.995
      p.x += p.vx
      p.y += p.vy
      p.rot += p.vr
      p.life -= 1
      g.save()
      g.translate(p.x, p.y)
      g.rotate(p.rot)
      g.globalAlpha = Math.min(1, p.life / 40)
      g.fillStyle = p.color
      g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      g.restore()
    }
    raf = particles.length ? requestAnimationFrame(frame) : 0
    if (!particles.length) g.clearRect(0, 0, canvas.width, canvas.height)
  }

  function burst() {
    const cx = canvas.width / 2
    const cy = canvas.height * 0.42
    for (let i = 0; i < 160; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 4 + Math.random() * 11
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 5,
        w: 6 + Math.random() * 8,
        h: 4 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        life: 140 + Math.random() * 100,
      })
    }
    if (!raf) raf = requestAnimationFrame(frame)
  }

  function destroy() {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', resize)
  }

  return { burst, destroy }
}
