// Kinetic Apple-grade motion + 60fps canvas + sticky story choreography + rhythm lab + Kośa preview + brief submission

import './motion.js'

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// 1. Staggered Scroll Reveals (forces immediate reveal on fast scroll or hash jump)
const revealEls = Array.from(document.querySelectorAll('.reveal'))
function revealVisible() {
  const cutoff = window.innerHeight + 160
  for (const el of revealEls) {
    if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top <= cutoff) {
      el.classList.add('is-visible')
    }
  }
}

if (reducedMotion || !('IntersectionObserver' in window)) {
  revealEls.forEach((el) => el.classList.add('is-visible'))
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.05, rootMargin: '0px 0px 160px 0px' }
  )
  revealEls.forEach((el) => observer.observe(el))
  revealVisible()
  window.addEventListener('scroll', revealVisible, { passive: true })
  window.addEventListener('hashchange', revealVisible)
}

// 2. Scroll Progress Hairline + Parallax Depth on Hero Prism & Bento Plates
const progressBar = document.getElementById('scroll-progress')
const heroImg = document.getElementById('hero-prism-img')
const bentoPlates = document.getElementById('bento-plates-img')
let pointerTiltX = 0
let pointerTiltY = 0

if (heroImg && !reducedMotion && window.matchMedia('(pointer: fine)').matches) {
  const stage = heroImg.closest('.hero-stage')
  stage?.addEventListener('pointermove', (e) => {
    const rect = stage.getBoundingClientRect()
    pointerTiltX = ((e.clientX - rect.left) / rect.width - 0.5) * 4
    pointerTiltY = ((e.clientY - rect.top) / rect.height - 0.5) * -4
  })
  stage?.addEventListener('pointerleave', () => {
    pointerTiltX = 0
    pointerTiltY = 0
  })
}

let scrollTicking = false
function updateScrollMotion() {
  scrollTicking = false
  const docH = document.documentElement.scrollHeight - window.innerHeight
  if (progressBar && docH > 0) {
    const ratio = Math.min(Math.max(window.scrollY / docH, 0), 1)
    progressBar.style.transform = `scaleX(${ratio})`
  }
  if (!reducedMotion) {
    if (heroImg) {
      const p = Math.min(Math.max(window.scrollY / 700, 0), 1)
      heroImg.style.transform = `scale(${1 + p * 0.04}) rotateX(${pointerTiltY}deg) rotateY(${pointerTiltX}deg)`
    }
    if (bentoPlates) {
      const rect = bentoPlates.getBoundingClientRect()
      const centerOffset = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight
      bentoPlates.style.transform = `scale(1.03) translateY(${Math.max(-14, Math.min(14, centerOffset * -18))}px)`
    }
  }
}

window.addEventListener(
  'scroll',
  () => {
    if (scrollTicking) return
    scrollTicking = true
    requestAnimationFrame(updateScrollMotion)
  },
  { passive: true }
)
if (heroImg && !reducedMotion) {
  heroImg.closest('.hero-stage')?.addEventListener('pointermove', () => {
    if (!scrollTicking) {
      scrollTicking = true
      requestAnimationFrame(updateScrollMotion)
    }
  })
}
updateScrollMotion()

// 3. 60fps Noise-to-Clarity Canvas (Stream mode for Brand, Matrix mode for Cobalt)
const canvas = document.getElementById('clarity-canvas')
if (canvas) {
  const ctx = canvas.getContext('2d')
  const mode = canvas.dataset.canvasMode || 'stream'
  const styles = getComputedStyle(document.documentElement)
  const sage = styles.getPropertyValue('--color-sage').trim() || '#9EB0AA'
  const ivory = styles.getPropertyValue('--color-ink-on-dark').trim() || '#EEF1EA'
  const accent = styles.getPropertyValue('--color-accent').trim() || '#B2101D'
  const accentBright = styles.getPropertyValue('--color-tech-yellow').trim() || '#8EB2FF'
  const monoFont = styles.getPropertyValue('--font-outlier').trim() || 'monospace'

  const COUNT = 120
  const particles = Array.from({ length: COUNT }, (_, i) => ({
    xNorm: i / COUNT + (Math.random() - 0.5) * 0.04,
    yBase: Math.random(),
    phase: Math.random() * Math.PI * 2,
    speed: 0.001 + Math.random() * 0.0014,
    radius: i % 10 === 0 ? 2.8 : 1.7,
    isAccent: i % 12 === 0,
  }))

  let width = 0
  let height = 0
  let active = true
  let rafId = null

  function resize() {
    const rect = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = rect.width
    height = rect.height
    canvas.width = Math.max(1, Math.floor(width * dpr))
    canvas.height = Math.max(1, Math.floor(height * dpr))
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function drawStream(time) {
    const t = time * 0.001
    for (const p of particles) {
      if (!reducedMotion) {
        p.xNorm += p.speed
        if (p.xNorm > 1.04) p.xNorm = -0.04
      }
      const convergence = Math.max(0, Math.min(1, (p.xNorm - 0.14) / 0.72))
      const chaos = (1 - convergence) * 0.4
      const yNorm =
        0.5 +
        (p.yBase - 0.5) * chaos +
        Math.sin(t * 1.4 + p.phase + p.xNorm * 5) * (0.08 * (1 - convergence * 0.72))

      const x = p.xNorm * width
      const y = yNorm * height

      ctx.beginPath()
      ctx.arc(x, y, p.radius, 0, Math.PI * 2)
      ctx.fillStyle = p.isAccent ? accent : convergence > 0.62 ? ivory : sage
      ctx.globalAlpha = 0.28 + convergence * 0.6
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  function drawMatrix(time) {
    const cols = 48
    const rows = 14
    const cw = width / cols
    const ch = height / rows
    const glyphs = ['·', ':', '+', '×', '▪']
    const t = time * 0.0014

    ctx.font = `500 12px ${monoFont}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    for (let c = 0; c < cols; c++) {
      const progress = c / (cols - 1)
      for (let r = 0; r < rows; r++) {
        const yRatio = r / (rows - 1)
        const wave = 0.5 + Math.sin(t + c * 0.22) * 0.14
        const dist = Math.abs(yRatio - wave)
        const noise = Math.sin(c * 1.7 + r * 3.1 + t * 0.6) * (1 - progress)

        let idx = 0
        if (dist < 0.08 + progress * 0.06) idx = progress > 0.65 ? 4 : 3
        else if (dist < 0.22 || Math.abs(noise) > 0.45) idx = 2
        else if (progress < 0.45) idx = 1

        ctx.fillStyle = idx === 4 ? accentBright : idx >= 2 ? sage : ivory
        ctx.globalAlpha = idx === 4 ? 0.78 : idx >= 2 ? 0.44 : 0.15
        ctx.fillText(glyphs[idx], (c + 0.5) * cw, (r + 0.5) * ch)
      }
    }
    ctx.globalAlpha = 1
  }

  function draw(time) {
    if (!ctx || !width || !height) return
    ctx.clearRect(0, 0, width, height)
    if (mode === 'matrix') drawMatrix(time)
    else drawStream(time)
  }

  function loop(time) {
    if (!active) return
    draw(time)
    if (!reducedMotion) rafId = requestAnimationFrame(loop)
  }

  resize()
  draw(0)
  window.addEventListener('resize', () => {
    resize()
    draw(0)
  })

  if ('IntersectionObserver' in window && !reducedMotion) {
    const canvasObs = new IntersectionObserver((entries) => {
      active = entries[0]?.isIntersecting ?? true
      if (active && !rafId) rafId = requestAnimationFrame(loop)
      else if (!active && rafId) {
        cancelAnimationFrame(rafId)
        rafId = null
      }
    })
    canvasObs.observe(canvas)
  }
}

// 4. Marquee Pause/Resume Control (Gate 18)
const marqueeBand = document.getElementById('marquee-band')
const marqueeToggle = document.getElementById('marquee-toggle')
if (marqueeBand && marqueeToggle) {
  marqueeToggle.addEventListener('click', () => {
    const next = marqueeBand.getAttribute('data-paused') !== 'true'
    marqueeBand.setAttribute('data-paused', next ? 'true' : 'false')
    marqueeToggle.setAttribute('aria-pressed', next ? 'true' : 'false')
    marqueeToggle.setAttribute('aria-label', next ? 'Play the scrolling ribbon' : 'Pause the scrolling ribbon')
  })
}

// 5. Sticky Scroll-Choreographed 4-Beat Inquiry Compass
const storyBeats = Array.from(document.querySelectorAll('.story-beat'))
const compassInner = document.getElementById('compass-inner')
const compassNum = document.getElementById('compass-num')
const storyLabel = document.getElementById('story-stage-label')
const storyTitle = document.getElementById('story-stage-title')
const storyDesc = document.getElementById('story-stage-desc')

function activateStoryBeat(beat) {
  for (const b of storyBeats) b.classList.toggle('is-active', b === beat)
  if (compassInner) compassInner.style.transform = `rotate(${beat.dataset.angle || 0}deg)`
  if (compassNum) compassNum.textContent = beat.dataset.step || '01'
  if (storyLabel) storyLabel.textContent = beat.dataset.label || ''
  if (storyTitle) storyTitle.textContent = beat.dataset.title || ''
  if (storyDesc) storyDesc.textContent = beat.dataset.desc || ''
  const idx = storyBeats.indexOf(beat)
  document.querySelectorAll('.story-visual > img').forEach((img, i) => img.classList.toggle('is-on', i === idx))
  document.querySelectorAll('.story-ticks i').forEach((t, i) => t.classList.toggle('is-on', i <= idx))
}

if (storyBeats.length && 'IntersectionObserver' in window) {
  const beatObs = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) activateStoryBeat(entry.target)
      }
    },
    { threshold: 0.4, rootMargin: '-20% 0px -30% 0px' }
  )
  storyBeats.forEach((b) => {
    beatObs.observe(b)
    b.addEventListener('click', () => activateStoryBeat(b))
  })
}

// 6. Interactive Engagement Rhythm Architect
const RHYTHMS = {
  audit: {
    summary: 'Extract every answerable insight from market, digital, and internal records before commissioning fieldwork.',
    frame: 30,
    synth: 55,
    field: 0,
    model: 15,
  },
  pricing: {
    summary: 'Isolate pack-price trade-offs using Choice-Based Conjoint, Gabor-Granger, and elasticity calibration.',
    frame: 20,
    synth: 15,
    field: 35,
    model: 30,
  },
  full: {
    summary: 'End-to-end multi-market study engineered inside Praśnaḥ Kośa with strict QC and strategic synthesis.',
    frame: 15,
    synth: 15,
    field: 45,
    model: 25,
  },
  embedded: {
    summary: 'Ongoing advisory leadership aligning measurement systems, secondary intelligence, and research governance.',
    frame: 25,
    synth: 30,
    field: 15,
    model: 30,
  },
}

const rhythmBtns = Array.from(document.querySelectorAll('[data-rhythm]'))
const rhythmSummary = document.getElementById('rhythm-summary')
function setPhase(name, pct) {
  const val = document.getElementById(`val-${name}`)
  const bar = document.getElementById(`bar-${name}`)
  if (val) val.textContent = `${pct}%`
  if (bar) bar.style.setProperty('--fill', String(Math.max(0.02, pct / 100)))
}

rhythmBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.rhythm
    const cfg = RHYTHMS[key]
    if (!cfg) return
    rhythmBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'))
    if (rhythmSummary) rhythmSummary.textContent = cfg.summary
    setPhase('frame', cfg.frame)
    setPhase('synth', cfg.synth)
    setPhase('field', cfg.field)
    setPhase('model', cfg.model)
  })
})

// 7. Praśnaḥ Kośa Platform Live Stage Switcher
const KOSA_MODES = {
  logic: {
    title: 'Structured questionnaire & routing engine',
    items: [
      ['Conditional loops', 'Dynamic pass-aware piping and skip routing across nested sections.'],
      ['Complex grids', 'Balanced matrix columns, exclusive options, and max-selection rules.'],
      ['Multi-language', 'Unified multi-market authoring without brittle duplicated files.'],
      ['Builder parity', 'Consistent respondent rendering across web and assisted interviews.'],
    ],
  },
  field: {
    title: 'Verified field operations & quality control',
    items: [
      ['Interview recording', 'Built-in recording and audit review to verify authentic participation.'],
      ['Quota & sampling', 'Strict respondent validation eliminating duplicate or incentive bias.'],
      ['Live field telemetry', 'Real-time completion visibility across regions and field teams.'],
      ['Zero third-party leaks', 'End-to-end encrypted data ownership under The Small Data Store.'],
    ],
  },
  export: {
    title: 'Structured analytical & decision exports',
    items: [
      ['Clean codeframes', 'Pre-synced variable names and Other-specify codification out of the box.'],
      ['Excel & analytics', 'Analysis-ready datasets ready for volumetric and conjoint modelling.'],
      ['Audit trail', 'Version-locked survey snapshots preserving exact respondent logic.'],
      ['Decision velocity', 'Days saved between final interview and executive alignment.'],
    ],
  },
}

const kosaBtns = Array.from(document.querySelectorAll('[data-kosa]'))
const kosaTitle = document.getElementById('kosa-title')
const kosaSpecs = document.getElementById('kosa-specs')
kosaBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const data = KOSA_MODES[btn.dataset.kosa]
    if (!data) return
    kosaBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'))
    if (kosaTitle) kosaTitle.textContent = data.title
    if (kosaSpecs) {
      kosaSpecs.innerHTML = ''
      for (const [heading, text] of data.items) {
        const li = document.createElement('li')
        const strong = document.createElement('strong')
        strong.textContent = heading
        const span = document.createElement('span')
        span.textContent = text
        li.append(strong, span)
        kosaSpecs.appendChild(li)
      }
    }
  })
})

// 8. Capsule Question Lens tabs
const tabs = Array.from(document.querySelectorAll('[role="tab"]'))
const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'))

function activateTab(tab, shouldFocus = false) {
  const targetId = tab.getAttribute('aria-controls')
  for (const t of tabs) {
    const selected = t === tab
    t.setAttribute('aria-selected', selected ? 'true' : 'false')
    t.tabIndex = selected ? 0 : -1
  }
  for (const panel of panels) panel.hidden = panel.id !== targetId
  if (shouldFocus) tab.focus({ preventScroll: true })
}

tabs.forEach((tab, index) => {
  tab.tabIndex = index === 0 ? 0 : -1
  tab.addEventListener('click', () => activateTab(tab))
  tab.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      activateTab(tabs[(index + 1) % tabs.length], true)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      activateTab(tabs[(index - 1 + tabs.length) % tabs.length], true)
    } else if (event.key === 'Home') {
      event.preventDefault()
      activateTab(tabs[0], true)
    } else if (event.key === 'End') {
      event.preventDefault()
      activateTab(tabs[tabs.length - 1], true)
    }
  })
})

document.querySelectorAll('[data-brief-focus]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const focusValue = btn.getAttribute('data-brief-focus')
    const radio = Array.from(document.querySelectorAll('input[name="topic"]')).find(
      (input) => input.value === focusValue
    )
    if (radio) radio.checked = true
    document.getElementById('brief')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })
    setTimeout(() => {
      document.getElementById('brief-name')?.focus({ preventScroll: true })
    }, 350)
  })
})

// 9. Automated "Share your brief" form submission
const form = document.getElementById('brief-form')
const submitBtn = document.getElementById('brief-submit')
const statusEl = document.getElementById('brief-status')

function setStatus(state, message) {
  if (!statusEl) return
  statusEl.dataset.state = state
  statusEl.textContent = message
}

if (form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault()

    const formData = new FormData(form)
    const payload = Object.fromEntries(
      Array.from(formData.entries()).map(([k, v]) => [k, String(v ?? '').trim()])
    )
    payload._gotcha = String(formData.get('_gotcha') || '')

    const need = [
      ['firstName', 'brief-name', 'Please enter your first name.'],
      ['email', 'brief-email', 'Please enter a valid email address.'],
      ['company', 'brief-company', 'Please tell us where you work.'],
      ['reason', 'brief-reason', 'Please choose a reason for reaching out.'],
      ['vertical', 'brief-vertical', 'Please choose the most relevant vertical.'],
    ]
    for (const [key, id, msg] of need) {
      const v = payload[key] || ''
      const bad = key === 'email' ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) : v.length < 1
      if (bad) { setStatus('error', msg); form.querySelector('#' + id)?.focus(); return }
    }

    const endpoint = form.dataset.endpoint || '/api/brief'
    const originalLabel = submitBtn ? submitBtn.textContent.trim() : 'Send enquiry'

    if (submitBtn) {
      submitBtn.disabled = true
      submitBtn.textContent = 'Sending…'
    }
    setStatus('', '')

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok || !data.ok) {
        setStatus(
          'error',
          data.error || 'We could not send your enquiry right now. Please email info@thesmalldatastore.com directly.'
        )
        if (data.field) {
          form.querySelector(`[name="${data.field}"]`)?.focus()
        }
        return
      }

      form.reset()
      setStatus('success', data.message || 'Thank you for your enquiry. We will get back to you.')
    } catch {
      setStatus(
        'error',
        'We could not reach our server just now. Please email info@thesmalldatastore.com directly.'
      )
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false
        submitBtn.textContent = originalLabel
      }
    }
  })
}
