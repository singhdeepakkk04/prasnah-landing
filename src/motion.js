// Motion layer: inertial smooth scroll, hero choreography, scroll-linked transitions,
// cursor spotlight, magnetic buttons, smart nav. Pure enhancement — page works without it.
import Lenis from 'lenis'
import './styles/motion.css'

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = window.matchMedia('(pointer: fine)').matches
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s))
const clamp = (v, a, b) => Math.min(Math.max(v, a), b)

/* ---------- 1. Hero headline: word-by-word rise + hand-drawn underline ---------- */
const h1 = $('#hero-heading')
if (h1 && !reduced) {
  const text = h1.textContent.trim()
  const words = text.split(/\s+/)
  h1.setAttribute('aria-label', text)
  h1.textContent = ''
  const accentFrom = Math.max(0, words.length - 2) // last two words get the underline
  let accent = null
  words.forEach((w, i) => {
    const span = document.createElement('span')
    span.className = 'mo-word'
    span.style.setProperty('--i', i)
    span.setAttribute('aria-hidden', 'true')
    span.textContent = w
    if (i >= accentFrom) {
      if (!accent) { h1.append(document.createElement('br')); accent = document.createElement('span'); accent.className = 'mo-accent'; h1.append(accent) } // fixed break: cycling words can never reflow the headline
      accent.append(span, i < words.length - 1 ? ' ' : '')
    } else {
      h1.append(span, ' ')
    }
  })
}

/* Rotating accent word: same character count so the line never reflows */
const ACCENT_WORDS = ['sharp', 'clear', 'crisp', 'exact', 'vital']
const accentWord = $('.mo-accent .mo-word')
if (accentWord && !reduced) {
  // each word gets its own measured slot (same letter count, so changes are only a few px); width animates
  const probe = accentWord.cloneNode(true)
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;animation:none'
  accentWord.parentElement.append(probe)
  const widths = ACCENT_WORDS.map((w) => { probe.textContent = w; return probe.getBoundingClientRect().width })
  probe.remove()
  const fit = (i) => { accentWord.style.width = `${Math.ceil(widths[i]) + 1}px` }
  accentWord.style.textAlign = 'left'
  accentWord.style.whiteSpace = 'nowrap'
  fit(0)
  accentWord.classList.add('mo-rot')
  let wi = 0
  setInterval(() => {
    if (document.hidden) return
    accentWord.classList.add('is-out')
    setTimeout(() => {
      wi = (wi + 1) % ACCENT_WORDS.length
      accentWord.textContent = ACCENT_WORDS[wi]
      fit(wi)
      accentWord.classList.remove('is-out'); accentWord.classList.add('is-in')
      requestAnimationFrame(() => requestAnimationFrame(() => accentWord.classList.remove('is-in')))
    }, 380)
  }, 3200)
}

/* Ambient orbs */
const hero = $('.hero')
const orbs = []
if (hero && !reduced) {
  ;['a', 'b', 'c'].forEach((k) => {
    const o = document.createElement('div')
    o.className = `hero-orb ${k}`
    o.setAttribute('aria-hidden', 'true')
    hero.prepend(o)
    orbs.push(o)
  })
}

/* ---------- 2. Smooth inertial scrolling ---------- */
let lenis = null
if (!reduced) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true, anchors: false })
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf) }
  requestAnimationFrame(raf)
  const navH = () => ($('.glass-nav')?.offsetHeight || 60) + 8
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#"]')
    if (!a) return
    const id = a.getAttribute('href')
    if (id.length < 2) { e.preventDefault(); lenis.scrollTo(0, { duration: 1.6 }); return }
    const target = $(id)
    if (!target) return
    e.preventDefault()
    lenis.scrollTo(target, { offset: -navH(), duration: 1.5, easing: (t) => 1 - Math.pow(1 - t, 4) })
    history.replaceState(null, '', id)
  })
}
const scrollY = () => (lenis ? lenis.scroll : window.scrollY)

/* ---------- 3. Auto-stagger reveals inside grids ---------- */
const groups = new Map()
$$('.reveal').forEach((el) => {
  if (el.style.getPropertyValue('--delay')) return
  const p = el.parentElement
  const n = groups.get(p) || 0
  groups.set(p, n + 1)
  if (n) el.style.setProperty('--delay', `${Math.min(n, 6) * 110}ms`)
})

/* ---------- 4. Cursor spotlight on cards ---------- */
if (finePointer && !reduced) {
  $$('.approach-card, .beyond-card, .reach-card, .bento-card, .story-beat, .rhythm-box').forEach((c) => {
    c.classList.add('mo-spot')
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect()
      c.style.setProperty('--mx', `${e.clientX - r.left}px`)
      c.style.setProperty('--my', `${e.clientY - r.top}px`)
    })
  })

  /* Magnetic pills */
  $$('.pill-primary, .pill-nav, .pill-ghost').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect()
      const x = (e.clientX - (r.left + r.width / 2)) * 0.22
      const y = (e.clientY - (r.top + r.height / 2)) * 0.32
      b.style.transform = `translate(${x}px, ${y}px)`
    })
    b.addEventListener('pointerleave', () => { b.style.transform = ''; b.style.transition = 'transform .6s cubic-bezier(.22,1,.36,1)' })
    b.addEventListener('pointerenter', () => { b.style.transition = 'transform .12s linear' })
  })
}

/* ---------- 5. Smart nav ---------- */
const nav = $('.glass-nav')
function navState(y) {
  if (!nav) return
  nav.classList.toggle('is-scrolled', y > 24)
}
// Active section highlight
const links = $$('.nav-item-link')
const map = new Map(links.map((l) => [l.getAttribute('href')?.slice(1), l]))
if ('IntersectionObserver' in window && links.length) {
  const secObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return
      links.forEach((l) => l.classList.remove('is-active'))
      map.get(en.target.id)?.classList.add('is-active')
    })
  }, { rootMargin: '-45% 0px -50% 0px' })
  map.forEach((_, id) => { const s = id && document.getElementById(id); if (s) secObs.observe(s) })
}

/* ---------- 6. Back to top ---------- */
const topBtn = document.createElement('button')
topBtn.className = 'to-top'
topBtn.type = 'button'
topBtn.setAttribute('aria-label', 'Back to top')
topBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>'
topBtn.addEventListener('click', () => (lenis ? lenis.scrollTo(0, { duration: 1.6 }) : window.scrollTo({ top: 0, behavior: 'smooth' })))
document.body.append(topBtn)

/* ---------- 7. Scroll-linked effects (one rAF-batched pass) ---------- */
const heroFade = $$('.hero-copy')
const parallax = [
  ...$$('.cinema-statement').map((el) => [el, 0.06]),
  ...$$('.cinema-aside').map((el) => [el, -0.04]),
  ...$$('.bento-hero-media').map((el) => [el, 0.05]),
]
parallax.forEach(([el]) => el.setAttribute('data-parallax', ''))
const showWin = $('.ks-window')
const showcase = $('.kosa-showcase')
if (showcase && !reduced) setTimeout(() => showcase.classList.add('is-tilted'), 3000)
const fieldSec = $('#field')
const fieldCols = []
const ribbons = []
let ticking = false
function frame() {
  ticking = false
  const y = scrollY()
  const vh = window.innerHeight
  navState(y)
  topBtn.classList.toggle('is-on', y > vh * 1.2)
  if (reduced) return
  // hero: text drifts up and fades, orbs parallax
  if (heroFade.length) {
    const p = clamp(y / (vh * 0.9), 0, 1)
    heroFade.forEach((el) => { el.style.opacity = String(1 - p * 0.85); el.style.translate = `0 ${p * -34}px` })
  }
  orbs.forEach((o, i) => { o.style.translate = `0 ${Math.min(y, vh * 1.2) * (0.12 + i * 0.06)}px` })
  if (fieldSec && fieldCols.length) {
    const r = fieldSec.getBoundingClientRect()
    const p = clamp((vh - r.top) / (vh + r.height), 0, 1) - 0.5 // -0.5 .. 0.5 across the section
    fieldCols.forEach((c, i) => c.style.setProperty('translate', `0 ${(i ? -1 : 1) * p * 70}px`))
  }
  ribbons.forEach(updateRibbon)
  if (showWin) showWin.style.setProperty('--hp', String(clamp(y / (vh * 0.55), 0, 1)))
  parallax.forEach(([el, k]) => {
    const r = el.parentElement.getBoundingClientRect() // parent is never transformed -> no feedback loop
    if (r.bottom < -200 || r.top > vh + 200) return
    el.style.setProperty('translate', `0 ${clamp((r.top + r.height / 2 - vh / 2) * k, -60, 60)}px`)
  })
}
function request() { if (!ticking) { ticking = true; requestAnimationFrame(frame) } }
window.addEventListener('scroll', request, { passive: true })
window.addEventListener('resize', request)
frame()


/* ---------- 9. Count-up stats ---------- */
const counters = $$('[data-count]')
if (counters.length && 'IntersectionObserver' in window && !reduced) {
  const cObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return
      cObs.unobserve(en.target)
      const el = en.target
      const to = parseFloat(el.dataset.count)
      const suffix = el.dataset.suffix || ''
      const t0 = performance.now()
      const step = (t) => {
        const p = clamp((t - t0) / 1600, 0, 1)
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))) + suffix
        if (p < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
  }, { threshold: 0.6 })
  counters.forEach((c) => { c.textContent = '0' + (c.dataset.suffix || ''); cObs.observe(c) })
}

/* ---------- 10. Stacking "deck" transitions between sections ---------- */
// Each section pins when its bottom reaches the viewport bottom, so the next section slides over it.
const deck = $$('main > section')
const deckOn = !reduced && window.matchMedia('(min-width: 900px)').matches
function layoutDeck() {
  const vh = window.innerHeight
  const wide = !reduced && window.matchMedia('(min-width: 900px)').matches
  deck.forEach((sec) => {
    // Only screen-sized sections stack. Very tall sections (story, contrast, field) are never pinned: they would
    // become huge GPU layers on retina screens and fail to paint. Short bands scroll normally.
    const h = sec.offsetHeight
    const on = wide && h >= vh * 0.95 && h <= vh * 1.5 && !sec.hasAttribute('data-no-deck')
    sec.classList.toggle('deck', on)
    sec.style.top = on ? `${Math.min(0, vh - sec.offsetHeight)}px` : ''
  })
}
if (deckOn || !reduced) {
  layoutDeck()
  window.addEventListener('resize', layoutDeck)
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(layoutDeck)
    deck.forEach((s) => ro.observe(s))
  }
  window.addEventListener('load', layoutDeck)
}
// darken the section being covered as the next one slides up
function deckCover() {
  if (reduced) return
  const vh = window.innerHeight
  deck.forEach((sec, i) => {
    const next = deck[i + 1]
    if (!next || !sec.classList.contains('deck')) return
    const top = next.getBoundingClientRect().top
    sec.style.setProperty('--cover', String(clamp(1 - top / vh, 0, 1) * 0.45))
  })
}
window.addEventListener('scroll', () => requestAnimationFrame(deckCover), { passive: true })


/* ---------- 11. Section ribbons: the big heading becomes a slim pinned ribbon ---------- */
function buildRibbon(sec, index, getItems, itemLabel) {
  const head = $('.section-center-head', sec)
  const title = $('h2', head)?.textContent?.trim()
  if (!head || !title) return
  const rib = document.createElement('div')
  rib.className = 'section-ribbon'
  rib.setAttribute('aria-hidden', 'true')
  rib.innerHTML = `<div class="container"><div class="ribbon-inner">
    <span class="ribbon-num">${index}</span><strong class="ribbon-title"></strong>
    <span class="ribbon-now"></span><span class="ribbon-bar"><i></i></span></div></div>`
  $('.ribbon-title', rib).textContent = title
  sec.prepend(rib)
  ribbons.push({ sec, head, rib, now: $('.ribbon-now', rib), bar: $('.ribbon-bar i', rib), getItems, itemLabel })
}
function updateRibbon(r) {
  const vh = window.innerHeight
  const navH = nav?.offsetHeight || 60
  const hb = r.head.getBoundingClientRect().bottom
  const sb = r.sec.getBoundingClientRect()
  const on = hb < navH + 24 && sb.bottom > navH + 140
  r.rib.classList.toggle('is-on', on)
  const prog = clamp((navH - sb.top) / Math.max(1, sb.height - vh * 0.6), 0, 1)
  r.bar.style.transform = `scaleX(${prog})`
  // current item = the one closest to the viewport's reading line
  const line = vh * 0.45
  let best = null, bestD = Infinity
  r.getItems().forEach((el) => { const b = el.getBoundingClientRect(); const d = Math.abs(b.top + b.height / 2 - line); if (d < bestD) { bestD = d; best = el } })
  const txt = best ? r.itemLabel(best) : ''
  if (r.now.textContent !== txt) r.now.textContent = txt
}
const storySec = $('#story'), contrastSec = $('#contrast')
if (storySec) buildRibbon(storySec, '01', () => $$('.story-beat', storySec), (el) => el.dataset.label || '')
if (contrastSec) buildRibbon(contrastSec, '02', () => $$('.breakdown-item', contrastSec), (el) => $('h4', el)?.textContent || '')
frame()


/* ---------- 12. Dashboard preview: one live data model drives every widget ---------- */
const dashWin = $('.ks-window')
if (dashWin) {
  const RANGES = {
    today: { labels: ['6a', '9a', '12p', '3p', '6p', '9p', 'Now'], clicks: [22, 41, 64, 58, 49, 37, 19], started: [16, 30, 47, 42, 36, 27, 14], done: [11, 21, 33, 29, 25, 18, 9], dev: [640, 260, 100], d: [8, 6, 11, 2], title: 'Today, by hour' },
    week:  { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], clicks: [118, 152, 131, 214, 189, 244, 236], started: [86, 121, 104, 160, 139, 170, 151], done: [76, 102, 88, 120, 96, 104, 82], dev: [580, 310, 110], d: [12, 9, 14, 3], title: 'Responses & clicks' },
    all:   { labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'], clicks: [410, 690, 820, 1010, 1190, 1420, 1650], started: [290, 480, 580, 730, 860, 1020, 1190], done: [210, 350, 430, 540, 640, 760, 890], dev: [550, 340, 110], d: [18, 15, 21, 5], title: 'All time, by week' },
  }
  const KEYS = ['clicks', 'started', 'done']
  const clone = (r) => ({ clicks: [...r.clicks], started: [...r.started], done: [...r.done], dev: [...r.dev] })
  const sum = (a) => a.reduce((x, y) => x + y, 0)
  let range = 'week'
  const target = clone(RANGES[range])
  const shown = clone(RANGES[range]) // chart + donut start in place (CSS draws them in)
  const kShown = { clicks: 0, started: 0, done: 0 } // KPI numbers count up from 0
  let rafId = null

  const els = {
    kpi: Object.fromEntries($$('[data-k]', dashWin).map((e) => [e.dataset.k, e])),
    delta: Object.fromEntries($$('[data-d]', dashWin).map((e) => [e.dataset.d, e])),
    f: Object.fromEntries($$('[data-f]', dashWin).map((e) => [e.dataset.f, e])),
    line: $('.ks-line', dashWin), line2: $('.ks-line2', dashWin), area: $('.ks-area', dashWin), pt: $('.ks-pt', dashWin),
    days: $$('#ks-days span'), title: $('#ks-trend-title'),
    dp: $$('.ks-dw .s', dashWin), devTop: $('[data-dev-top]'), devPct: $$('[data-dev]', dashWin),
  }
  const W = 300, H = 104, TOP = 8, BOT = H - 10
  const smooth = (p) => p.reduce((d, [x, y], i) => i === 0 ? `M${x.toFixed(1)},${y.toFixed(1)}` : d + ` C${((p[i - 1][0] + x) / 2).toFixed(1)},${p[i - 1][1].toFixed(1)} ${((p[i - 1][0] + x) / 2).toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`, '')
  const fmt = (v) => Math.round(v).toLocaleString('en-IN')

  function draw() {
    const mx = Math.max(...shown.clicks, ...shown.done, 1) * 1.12
    const pts = (a) => a.map((v, i) => [(i * W) / 6, BOT - (v / mx) * (BOT - TOP)])
    const pc = pts(shown.clicks), pd = pts(shown.done)
    els.line2.setAttribute('d', smooth(pc))
    els.line.setAttribute('d', smooth(pd))
    els.area.setAttribute('d', `${smooth(pd)} L${W},${H} L0,${H} Z`)
    els.pt.setAttribute('cx', pd[6][0].toFixed(1)); els.pt.setAttribute('cy', pd[6][1].toFixed(1))
    els.kpi.clicks.textContent = fmt(kShown.clicks)
    els.kpi.started.textContent = fmt(kShown.started)
    els.kpi.done.textContent = fmt(kShown.done)
    els.kpi.rate.textContent = (kShown.started > 0 ? Math.round((kShown.done / kShown.started) * 100) : 0) + '%'
    const fv = { clicks: kShown.clicks, started: kShown.started, done: kShown.done, approved: kShown.done * 0.945 }
    Object.entries(fv).forEach(([k, v]) => {
      const row = els.f[k]; if (!row) return
      row.style.setProperty('--w', `${kShown.clicks > 0 ? Math.min(100, (v / kShown.clicks) * 100).toFixed(1) : 0}%`)
      row.querySelector('[data-fv]').textContent = fmt(v)
    })
    const tot = sum(shown.dev); let off = 0
    const pct = shown.dev.map((v) => (v / tot) * 100)
    els.dp.forEach((c, i) => { c.style.strokeDasharray = `${pct[i].toFixed(2)} ${(100 - pct[i]).toFixed(2)}`; c.style.strokeDashoffset = `${(-off).toFixed(2)}`; off += pct[i] })
    els.devPct.forEach((b) => { b.textContent = Math.round(pct[Number(b.dataset.dev)]) + '%' })
    els.devTop.textContent = Math.round(pct[0]) + '%'
  }

  function step() {
    rafId = null
    let moving = false
    const ease = (a, b, t) => { const n = a + (b - a) * t; if (Math.abs(b - n) > 0.04) { moving = true; return n } return b }
    KEYS.forEach((k) => { shown[k] = shown[k].map((v, i) => ease(v, target[k][i], 0.14)) })
    shown.dev = shown.dev.map((v, i) => ease(v, target.dev[i], 0.14))
    KEYS.forEach((k) => { kShown[k] = ease(kShown[k], sum(target[k]), 0.07) })
    draw()
    if (moving) rafId = requestAnimationFrame(step)
  }
  const kick = () => {
    if (reduced) { KEYS.forEach((k) => { shown[k] = [...target[k]]; kShown[k] = sum(target[k]) }); shown.dev = [...target.dev]; draw() }
    else if (!rafId) rafId = requestAnimationFrame(step)
  }

  function applyLabels() {
    const r = RANGES[range]
    els.days.forEach((d, i) => { d.textContent = r.labels[i] })
    if (els.title) els.title.textContent = r.title
    ;['clicks', 'started', 'done', 'rate'].forEach((k, i) => { const e = els.delta[k]; if (e) e.textContent = k === 'rate' ? `▲ ${r.d[i]} pts` : `▲ ${r.d[i]}%` })
  }

  // Today / 7 days / All: every widget morphs to the new range
  $$('.ks-seg button', dashWin).forEach((btn) => btn.addEventListener('click', () => {
    range = btn.dataset.range
    $$('.ks-seg button', dashWin).forEach((b) => b.classList.toggle('on', b === btn))
    const r = clone(RANGES[range])
    KEYS.forEach((k) => { target[k] = r[k] }); target.dev = r.dev
    applyLabels(); kick()
  }))

  // realtime events touch everything: chart, KPIs, funnel, donut, feed
  const feed = $('#ks-feed')
  const cities = ['Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Hyderabad', 'Pune', 'Kolkata', 'Ahmedabad']
  const DEV = ['Mobile', 'Desktop', 'Tablet']
  const pickDev = () => { let r = Math.random() * sum(target.dev); for (let i = 0; i < 3; i++) { r -= target.dev[i]; if (r <= 0) return i } return 0 }
  let cityIdx = 0
  function tick() {
    const roll = Math.random(), dev = pickDev()
    const kind = roll < 0.5 ? 'Link opened' : roll < 0.8 ? 'Survey started' : 'Completed'
    const mult = range === 'all' ? 9 : range === 'today' ? 2 : 3
    if (kind === 'Link opened') target.clicks[6] += mult
    else if (kind === 'Survey started') { target.started[6] += mult; target.clicks[6] += Math.ceil(mult / 3) }
    else { target.done[6] += mult; target.started[6] += Math.ceil(mult / 3) }
    target.dev[dev] += range === 'all' ? 36 : range === 'today' ? 14 : 18
    const li = document.createElement('li')
    if (kind === 'Completed') li.className = 'c'
    li.innerHTML = '<i></i><b></b><span></span><em>now</em>'
    li.children[1].textContent = kind
    li.children[2].textContent = `${cities[cityIdx++ % cities.length]} · ${DEV[dev]}`
    feed.prepend(li)
    while (feed.children.length > 4) feed.lastElementChild.remove()
    Array.from(feed.children).forEach((c, i) => { if (i) c.lastElementChild.textContent = ['', '4s', '9s', '15s'][i] })
    kick()
  }

  applyLabels()
  if (reduced) { KEYS.forEach((k) => { kShown[k] = sum(target[k]) }); draw() }
  else {
    setTimeout(() => { if (!rafId) rafId = requestAnimationFrame(step) }, 600) // KPI count-up
    let timer = null
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting && !timer) timer = setInterval(tick, 1200)
      else if (!es[0].isIntersecting && timer) { clearInterval(timer); timer = null }
    })
    setTimeout(() => io.observe($('.kosa-showcase')), 3200)
  }
}
