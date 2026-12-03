'use strict'
/* 이지 다이어트 — 이레 & 지은 둘만 쓰는 다이어트 기록 앱 */

// ---------- 상수 ----------
const PEOPLE = { ire: '이레', jieun: '지은' }
const other = p => (p === 'ire' ? 'jieun' : 'ire')
// 50색: 10가지 색조 × 5단계 톤. 채도를 낮춰 차분하게.
const HUES = [4, 28, 45, 135, 170, 192, 211, 240, 275, 335]
const TONES = [[60, 86], [52, 76], [48, 64], [46, 52], [40, 40]]
const PALETTE = TONES.flatMap(([s, l]) => HUES.map(h => `hsl(${h},${s}%,${l}%)`))
const MOODS = ['😄', '🙂', '😐', '😣', '😫']
const MOOD_LABEL = { '😄': '아주 좋음', '🙂': '좋음', '😐': '보통', '😣': '힘듦', '😫': '아주 힘듦' }
const MOOD_MOUTH = { '😄': 'M8 13.5c1.1 2 2.5 3 4 3s2.9-1 4-3', '🙂': 'M8.5 14.5c1 1 2.2 1.5 3.5 1.5s2.5-.5 3.5-1.5', '😐': 'M9 15h6', '😣': 'M8.5 16c1-1 2.2-1.5 3.5-1.5s2.5.5 3.5 1.5', '😫': 'M8 16.8c1.1-1.9 2.5-2.8 4-2.8s2.9.9 4 2.8' }
const moodIcon = (m, size = 24) => m && MOOD_MOUTH[m] ? `<svg class="mood-ic" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" role="img" aria-label="${MOOD_LABEL[m]}"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r=".9" fill="currentColor" stroke="none"/><path d="${MOOD_MOUTH[m]}"/></svg>` : ''
const MEALS = [['b', '아침'], ['l', '점심'], ['d', '저녁'], ['s', '간식']]
const EMOJIS = ['🥩', '🍣', '🍕', '🍗', '🍰', '🍜', '🍦', '🧋', '🍺', '🛍️', '🎁', '✈️', '🎬', '💆']
const RTYPES = { kg: 'kg 감량', pct: '% 감량', streak: '연속 기록', goal: '목표 체중' }
const SETTLE_DAYS = 20
const KNOCK_MIN = 60 // 문 열어주면 볼 수 있는 시간(분)

// ---------- 유틸 ----------
const $ = s => document.querySelector(s)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const today = () => ymd(new Date())
const toDate = s => new Date(s + 'T00:00:00')
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d) }
const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5)
const WD = '일월화수목금토'
const fmtD = s => { const d = toDate(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WD[d.getDay()]})` }
const longD = s => { const d = toDate(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일` }
const mdK = s => { const d = toDate(s); return `${d.getMonth() + 1}월 ${d.getDate()}일` }
const md = s => { const d = toDate(s); return `${d.getMonth() + 1}/${d.getDate()}` }
const r1 = n => Math.round(n * 10) / 10
const sign = n => (n > 0 ? '+' : '') + r1(n)
const clamp = n => Math.max(0, Math.min(1, n))
const uid = () => crypto.randomUUID()
const hsl = c => (String(c).match(/[\d.]+/g) || [0, 0, 60]).map(Number)
// 같은 색에서 나오는 강조색 두 가지: 면·선용(accent)과 글자용(accentText, 대비를 위해 더 진하거나 밝게)
const accentOf = c => { const [h, s] = hsl(c); return `hsl(${h},${Math.max(s, 50)}%,${isDark() ? 62 : 46}%)` }
const accentTextOf = c => { const [h, s] = hsl(c); return `hsl(${h},${Math.max(s, 50)}%,${isDark() ? 72 : 36}%)` }
const deep = c => accentOf(c)
const softOf = c => { const [h, s0] = hsl(c), s = Math.max(s0, 50); return isDark() ? `hsl(${h},${Math.min(s, 28)}%,15%)` : `hsl(${h},${s}%,92%)` }
// 실제 밝기(상대 휘도)로 글자색을 골라요: 흰 글자가 4.5:1 이상 대비면 흰색, 아니면 어두운 글자
function lum(c) {
  const [h, s, l] = hsl(c).map((v, i) => (i ? v / 100 : v)), a = s * Math.min(l, 1 - l)
  const f = n => { const k = (n + h / 30) % 12, v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * f(0) + 0.7152 * f(8) + 0.0722 * f(4)
}
const ink = c => (lum(c) <= 0.183 ? '#FFFFFF' : '#1D2230')
const isDark = () => { const t = localStorage.getItem('ez-theme') || 'system'; return t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches) }
// 사용자가 고른 색으로 앱 전체 강조색을 만들어요
function paintColor(c) {
  const [h, s0] = hsl(c), s = Math.max(s0, 50), dark = isDark(), accent = accentOf(c)
  const vars = {
    '--me': c, '--me-deep': accent, '--accent': accent, '--on-accent': ink(accent), '--blue': accentTextOf(c),
    '--me-soft': softOf(c),
  }
  for (const k in vars) document.documentElement.style.setProperty(k, vars[k])
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// 화면 전환을 부드럽게(지원 브라우저만). 미지원이면 그냥 바로 바꿔요.
function smooth(fn) {
  if (!document.startViewTransition || reduced() || document.hidden) return fn()
  const t = document.startViewTransition(fn)
  for (const p of [t.ready, t.finished, t.updateCallbackDone]) p?.catch(() => {}) // 전환이 건너뛰어져도 화면은 바뀌어요. 에러만 조용히 무시.
}

function streakInfo(dates) {
  const ds = [...new Set(dates)].sort()
  let best = 0, cur = 0, prev = null
  for (const d of ds) { cur = prev && diffDays(prev, d) === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = d }
  const now = prev && diffDays(prev, today()) <= 1 ? cur : 0
  return { best, now }
}

// ---------- 데이터 ----------
const cfg = window.EZ_CONFIG || {}
const sb = cfg.url && window.supabase ? window.supabase.createClient(cfg.url, cfg.key) : null
const items = new Map()
const urlCache = new Map()
// shortcut: 데모 모드는 localStorage(약 5MB)에 사진까지 넣어서 사진 몇십 장이면 꽉 차요. 실제 사용은 Supabase 연결 후.
const saveDemo = () => localStorage.setItem('ez-demo', JSON.stringify([...items.values()]))

const db = {
  async load() {
    let rows = []
    if (sb) {
      for (let from = 0; ; from += 1000) { // Supabase는 한 번에 1000줄까지라 나눠서 가져와요
        const r = await sb.from('items').select('id,kind,data').range(from, from + 999)
        if (r.error) throw r.error
        rows = rows.concat(r.data)
        if (r.data.length < 1000) break
      }
      try { localStorage.setItem('ez-cache', JSON.stringify(rows)) } catch {} // 공간이 부족하면 보관만 건너뛰어요
    } else rows = JSON.parse(localStorage.getItem('ez-demo') || '[]')
    items.clear()
    rows.forEach(r => items.set(r.id, r))
  },
  async put(id, kind, data) {
    offlineGuard()
    if (sb) { const r = await sb.from('items').upsert({ id, kind, data, updated_at: new Date().toISOString() }); if (r.error) throw r.error }
    items.set(id, { id, kind, data })
    if (!sb) saveDemo()
  },
  async del(id) {
    offlineGuard()
    if (sb) { const r = await sb.from('items').delete().eq('id', id); if (r.error) throw r.error }
    items.delete(id)
    if (!sb) saveDemo()
  },
  // 둘이 같이 쓰는 항목은 최신본을 다시 읽고 고쳐서 서로 덮어쓰지 않게 해요
  async patch(id, fn) {
    let cur = items.get(id)
    if (sb) { const r = await sb.from('items').select('id,kind,data').eq('id', id).maybeSingle(); if (r.error) throw r.error; cur = r.data }
    if (!cur) throw new Error('이미 삭제된 항목이에요')
    await db.put(id, cur.kind, fn(structuredClone(cur.data)))
  },
  async upload(path, blob) {
    if (!sb) return await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob) })
    const r = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' })
    if (r.error) throw r.error
    return path
  },
  async removeFile(path) { if (sb) { const r = await sb.storage.from('photos').remove([path]); if (r.error) throw r.error } },
  async urls(paths) {
    if (!sb) return paths.map(p => [p, p])
    const r = await sb.storage.from('photos').createSignedUrls(paths, 6 * 3600)
    if (r.error) throw r.error
    return r.data.filter(x => x.signedUrl).map(x => [x.path, x.signedUrl])
  },
}

function offlineGuard() { if (sb && (S.offline || !navigator.onLine)) throw new Error('오프라인이라 저장할 수 없어요. 인터넷에 연결된 뒤 다시 해 주세요') }
function loadCache() {
  const rows = JSON.parse(localStorage.getItem('ez-cache') || 'null')
  if (!rows) return false
  items.clear()
  rows.forEach(r => items.set(r.id, r))
  return true
}

const all = kind => [...items.values()].filter(r => r.kind === kind).map(r => ({ ...r.data, id: r.id }))
const prof = p => items.get('profile:' + p)?.data
const couple = () => items.get('meta:couple')?.data
const nick = p => prof(p)?.nickname || PEOPLE[p]
const color = p => prof(p)?.color || 'hsl(240,4%,58%)'
const entries = p => all('entry').filter(e => e.person === p).sort((a, b) => (a.date < b.date ? -1 : 1))
const weights = p => entries(p).filter(e => e.weight)
const entryOf = (p, d) => items.get(`entry:${p}:${d}`)?.data
const photosOf = (p, kind) => all('photo').filter(x => x.person === p && (!kind || x.kind === kind)).sort((a, b) => (a.date === b.date ? a.at - b.at : a.date < b.date ? -1 : 1))
const latestW = p => weights(p).at(-1)?.weight ?? prof(p)?.startWeight
const recordDates = p => entries(p).map(e => e.date)

// ---------- 상태 ----------
const S = { screen: 'boot', me: null, tab: 'home', view: null, pin: '', fails: 0, cal: null, gMode: 'kg', gRange: 30, pk: 'selfie', rTab: 'locked', hiddenAt: Date.now() }

async function hash(p, pin) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`ez:${p}:${pin}`))
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
}

let toastTimer
function toast(m, ms = 2200) {
  $('#toast').innerHTML = `<div>${esc(m)}</div>`
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('#toast').innerHTML = ''), ms)
}
const run = async f => { try { await f() } catch (err) { console.error(err); toast('문제가 생겼어요: ' + (err.message || err), 4000) } }

// ---------- 시트 (아래에서 올라오는 창) ----------
let closeTimer
const sheetOpen = () => !!$('#sheet .panel') && !$('#sheet').classList.contains('closing')
let sheetSeq = 0
function sheet(html, tall) {
  clearTimeout(closeTimer)
  const el = $('#sheet'), wasOpen = sheetOpen(), seq = ++sheetSeq
  const paint = () => {
    if (seq !== sheetSeq) return
    el.classList.remove('closing')
    el.innerHTML = `<div class="backdrop" data-a="close" ${wasOpen ? 'style="animation:none"' : ''}></div><div class="panel ${tall ? 'tall' : ''} ${wasOpen ? 'still' : ''}" role="dialog" aria-modal="true">${html}</div>`
    settleSegs(el)
    run(() => hydrate(el))
  }
  wasOpen ? smooth(paint) : paint()
}
function closeSheet() {
  const el = $('#sheet')
  S.day = null
  if (!el.innerHTML) return
  el.classList.add('closing')
  closeTimer = setTimeout(() => { el.innerHTML = ''; el.classList.remove('closing') }, 400)
}
// 시트를 아래로 끌어내려 닫기
let drag
document.addEventListener('touchstart', e => {
  const p = e.target.closest('.panel')
  if (!p || p.scrollTop > 0 || e.target.closest('input,textarea,select,.cmp,.hscroll,.strip')) return
  drag = { p, y: e.touches[0].clientY, dy: 0 }
}, { passive: true })
document.addEventListener('touchmove', e => {
  if (!drag) return
  drag.dy = Math.max(0, e.touches[0].clientY - drag.y)
  drag.p.style.transition = 'none'
  drag.p.style.transform = `translateY(${drag.dy}px)`
}, { passive: true })
document.addEventListener('touchend', () => {
  if (!drag) return
  const { p, dy } = drag
  drag = null
  if (dy > 110) { p.style.transition = ''; return closeSheet() } // 끌어내린 위치에서 이어서 내려가요
  p.style.transition = 'transform .45s var(--ease)'
  p.style.transform = ''
})

async function hydrate(root) {
  const imgs = [...root.querySelectorAll('img[data-p]')]
  const now = Date.now()
  const need = [...new Set(imgs.map(i => i.dataset.p).filter(p => !(urlCache.get(p)?.exp > now)))]
  if (need.length) { try { (await db.urls(need)).forEach(([p, u]) => urlCache.set(p, { u, exp: now + 5 * 3600e3 })) } catch { /* 연결되면 다음 화면에서 다시 받아요 */ } }
  imgs.forEach(i => { i.onerror = () => i.closest('.thumb')?.classList.add('broken'); const c = urlCache.get(i.dataset.p); if (c && i.getAttribute('src') !== c.u) i.src = c.u })
}

// 사진은 올릴 때 자동으로 줄여요: 긴 쪽 1280px, 장당 300KB 이하가 될 때까지 화질을 조금씩 낮춰요
async function compress(file, max = 1280, q = 0.8) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(img.naturalWidth * s)
    c.height = Math.round(img.naturalHeight * s)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    const toBlob = qq => new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('사진을 읽지 못했어요'))), 'image/jpeg', qq))
    let blob = await toBlob(q)
    while (blob.size > 300e3 && q > 0.5) blob = await toBlob((q -= 0.1))
    return blob
  } finally { URL.revokeObjectURL(url) }
}

function applyTheme() {
  const t = localStorage.getItem('ez-theme') || 'system'
  if (t === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = t
}

// ---------- 계산 ----------
function stats(p, from, to) {
  const end = to < today() ? to : today()
  const inR = d => d >= from && d <= end
  const es = weights(p).filter(e => inR(e.date))
  const pr = prof(p)
  const first = es[0]?.weight, last = es.at(-1)?.weight
  const recDays = new Set(recordDates(p).filter(inR)).size
  const total = Math.max(1, diffDays(from, end) + 1)
  const selfies = photosOf(p, 'selfie').filter(x => inR(x.date))
  const rewards = all('reward').filter(r => r.unlocked?.[p] && inR(ymd(new Date(r.unlocked[p]))) && (r.scope === 'couple' || r.owner === p))
  return {
    es, first, last, recDays, total,
    change: es.length ? r1(last - first) : null,
    pct: es.length ? r1(((last - first) / first) * 100) : null,
    low: es.length ? Math.min(...es.map(e => e.weight)) : null,
    goal: es.length && pr.startWeight > pr.targetWeight ? Math.round(clamp((pr.startWeight - last) / (pr.startWeight - pr.targetWeight)) * 100) : null,
    best: streakInfo(recordDates(p).filter(inR)).best,
    selfies, meals: photosOf(p, 'meal').filter(x => inR(x.date)).length, rewards,
  }
}

function movingAvg(es) {
  return es.map(e => {
    const win = es.filter(x => x.date <= e.date && diffDays(x.date, e.date) < 7)
    return { d: e.date, v: r1(win.reduce((s, x) => s + x.weight, 0) / win.length) }
  })
}

function prog(r, p) {
  const pr = prof(p)
  if (!pr) return { ratio: 0, met: false, left: '아직 시작 전이에요' }
  const cur = latestW(p), s = pr.startWeight
  let ratio, left
  if (r.type === 'kg') { const lost = r1(s - cur); ratio = lost / r.value; left = `${r1(r.value - lost)}kg 남음` }
  else if (r.type === 'pct') { const lost = r1(((s - cur) / s) * 100); ratio = lost / r.value; left = `${r1(r.value - lost)}% 남음` }
  else if (r.type === 'streak') { const b = streakInfo(recordDates(p)).best; ratio = b / r.value; left = `${r.value - b}일 남음` }
  else { ratio = s > pr.targetWeight ? (s - cur) / (s - pr.targetWeight) : cur <= pr.targetWeight ? 1 : 0; left = `${r1(cur - pr.targetWeight)}kg 남음` }
  return { ratio: clamp(ratio), met: ratio >= 1 - 1e-9, left }
}
const rLabel = r => (r.type === 'goal' ? '목표 체중 도달' : r.type === 'streak' ? `${r.value}일 연속 기록` : r.type === 'kg' ? `${r.value}kg 감량` : `${r.value}% 감량`)

async function checkRewards() {
  const me = S.me
  for (const r of all('reward')) {
    if ((r.scope === 'solo' && r.owner !== me) || r.unlocked?.[me] || !prog(r, me).met) continue
    await db.patch(r.id, d => ({ ...d, unlocked: { ...(d.unlocked || {}), [me]: Date.now() } }))
    toast(`${esc(r.emoji)} '${r.title}' 보상이 열렸어요`, 3500)
  }
}

const myKnock = () => all('knock').filter(k => k.from === S.me).sort((a, b) => a.at - b.at).at(-1)
function visitLeft() {
  const k = myKnock()
  return k?.status === 'approved' ? Math.max(0, KNOCK_MIN - (Date.now() - k.approvedAt) / 60000) : 0
}
const who = () => (S.view && visitLeft() > 0 ? S.view : S.me)

function periods() {
  const st = couple()?.startDate
  if (!st) return []
  const n = Math.floor(diffDays(st, today()) / SETTLE_DAYS)
  return Array.from({ length: n }, (_, i) => ({ no: i + 1, from: addDays(st, SETTLE_DAYS * i), to: addDays(st, SETTLE_DAYS * i + SETTLE_DAYS - 1) }))
}

// ---------- 차트 (SVG) ----------
let chartN = 0
function chart(series, { target, h = 190, notes = [] } = {}) {
  const gid = 'glow' + ++chartN
  const pts = series.flatMap(s => s.pts)
  if (!pts.length) return '<div class="empty">아직 체중 기록이 없어요</div>'
  const W = 340, H = h, L = 34, R = 6, T = 10, B = 22
  const ds = pts.map(p => p.d).sort(), d0 = ds[0], d1 = ds.at(-1), span = Math.max(1, diffDays(d0, d1))
  const vs = pts.map(p => p.v).concat(target != null ? [target] : [])
  let lo = Math.min(...vs), hi = Math.max(...vs)
  const pad = Math.max(0.5, (hi - lo) * 0.12)
  lo -= pad; hi += pad
  const x = d => (L + (diffDays(d0, d) / span) * (W - L - R)).toFixed(1)
  const y = v => (T + ((hi - v) / (hi - lo)) * (H - T - B)).toFixed(1)
  let g = ''
  for (let i = 0; i <= 3; i++) {
    const v = lo + ((hi - lo) * i) / 3
    g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${+y(v) + 3}" text-anchor="end">${r1(v)}</text>`
  }
  g += `<text x="${L}" y="${H - 4}">${md(d0)}</text><text x="${W - R}" y="${H - 4}" text-anchor="end">${md(d1)}</text>`
  if (target != null) g += `<line x1="${L}" x2="${W - R}" y1="${y(target)}" y2="${y(target)}" stroke="var(--label3)" stroke-width="1" stroke-dasharray="3 3"/>`
  const solo = series.filter(s => !s.dash && s.pts.length).length === 1
  // 점들을 부드러운 곡선으로 잇기(캣멀-롬)
  const curve = ps => ps.map((p, i) => {
    const X = +x(p.d), Y = +y(p.v)
    if (!i) return `M${X} ${Y}`
    const a = ps[i - 2] || ps[i - 1], b = ps[i - 1], c = ps[i + 1] || p, bx = +x(b.d), by = +y(b.v)
    return `C${(bx + (X - +x(a.d)) / 6).toFixed(1)} ${(by + (Y - +y(a.v)) / 6).toFixed(1)} ${(X - (+x(c.d) - bx) / 6).toFixed(1)} ${(Y - (+y(c.v) - by) / 6).toFixed(1)} ${X} ${Y}`
  }).join('')
  for (const s of series) {
    if (!s.pts.length) continue
    const d = curve(s.pts)
    if (s.dash) { g += `<g opacity=".28"><path class="trend" d="${d}" fill="none" stroke="${s.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g>`; continue }
    // 선이 하나뿐이면 아래를 옅게 채워요
    if (solo && s.pts.length > 1) g += `<linearGradient id="${gid}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".22"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient><path class="area" d="${d}L${x(s.pts.at(-1).d)} ${H - B}L${x(s.pts[0].d)} ${H - B}Z" fill="url(#${gid}a)"/>`
    g += `<path class="line" pathLength="1" d="${d}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`
    // 꼭짓점: 은은하게 빛나는 점, 마지막 점은 천천히 숨 쉬듯 빛나요
    if (s.pts.length <= 31) g += s.pts.slice(0, -1).map((p, i) => `<circle class="dot" filter="url(#${gid})" style="--i:${i}" cx="${x(p.d)}" cy="${y(p.v)}" r="2.6" fill="${s.color}"/>`).join('')
    const last = s.pts.at(-1), n = s.pts.length <= 31 ? s.pts.length - 1 : 0
    g += `<g class="tip" style="--i:${n};color:${s.color}"><circle class="halo" cx="${x(last.d)}" cy="${y(last.v)}" r="4" fill="currentColor"/>
      <circle cx="${x(last.d)}" cy="${y(last.v)}" r="4.2" fill="currentColor" filter="url(#${gid})"/><circle cx="${x(last.d)}" cy="${y(last.v)}" r="1.6" fill="var(--card)"/></g>`
  }
  for (const n of notes) g += `<text class="note" x="${Math.min(W - R - 30, Math.max(L + 30, +x(n.d)))}" y="${+y(n.v) + (n.below ? 16 : -10)}" text-anchor="middle">${n.text}</text>`
  return `<svg class="chart ${S.drawNow ? 'draw' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="체중 그래프">
    <defs><filter id="${gid}" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="b"/><feComponentTransfer in="b" result="s"><feFuncA type="linear" slope=".8"/></feComponentTransfer><feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${g}</svg>`
}

// ---------- 공용 조각 ----------
const avatar = (p, lg, id) => `<span class="avatar ${lg ? 'lg' : ''}" ${id ? `id="${id}"` : ''} style="background:${color(p)};color:${ink(color(p))}">${esc(nick(p)[0])}</span>`
// 라이트 모드는 흰 아이콘, 다크 모드는 남색 아이콘
const appIcon = cls => `<img class="${cls} only-light" src="icons/icon.svg" alt=""><img class="${cls} only-dark" src="icons/icon-dark.svg" alt="">`
// 세그먼트도 탭 바처럼 유리 렌즈가 글자 뒤로 미끄러져요.
// 다시 그려질 때는 이전 위치에서 시작해 새 위치로 이동하도록, 마지막 위치를 기억해 둬요.
const segPos = {}
function seg(action, cur, opts) {
  const i = Math.max(0, opts.findIndex(([v]) => String(v) === String(cur))), from = segPos[action] ?? i
  segPos[action] = i
  return `<div class="seg" role="tablist" style="--n:${opts.length}"><i class="seg-lens" data-to="${i}" style="transform:translateX(${from * 100}%)"><i></i></i>${opts.map(([v, l], j) =>
    `<button role="tab" aria-selected="${j === i}" data-a="${action}" data-v="${v}" class="${j === i ? 'on' : ''}">${l}</button>`).join('')}</div>`
}
function moveLens(lens, i) {
  const to = `translateX(${i * 100}%)`
  if (lens.style.transform === to) return
  void lens.offsetWidth // 시작 위치를 먼저 그린 뒤 옮겨야 미끄러져요
  lens.style.transform = to
  if (!reduced()) lens.firstChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18, .86)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.32,.72,0,1)' })
}
function settleSegs(root) { root.querySelectorAll('.seg-lens[data-to]').forEach(l => { const i = +l.dataset.to; delete l.dataset.to; moveLens(l, i) }) }
function segSelect(el) { // 다시 그리지 않고 선택만 옮길 때
  const box = el.parentElement, btns = [...box.querySelectorAll('button')], i = btns.indexOf(el)
  btns.forEach(b => { b.classList.toggle('on', b === el); b.setAttribute('aria-selected', b === el) })
  segPos[el.dataset.a] = i
  moveLens(box.querySelector('.seg-lens'), i)
}
const thumb = (ph, label) => `<button class="thumb" data-a="photoOpen" data-id="${ph.id}"><img data-p="${esc(ph.path)}" alt="${ph.kind === 'meal' ? '식단' : '셀카'} 사진" loading="lazy">${label ? `<small>${label}</small>` : ''}</button>`
const palette = cur => `<div class="palette">${PALETTE.map(c => `<button data-a="color" data-v="${c}" style="background:${c}" class="${c === cur ? 'on' : ''}" aria-label="색 선택"></button>`).join('')}</div>`
const scopeLabel = d => `<span class="label-sm">${d.scope === 'couple' ? '함께' : '나만'}</span>`
const nav = title => `<header class="nav"><div><div class="date">${longD(today())}</div>${title ? `<h1>${title}</h1>` : ''}</div><button data-a="settings" aria-label="설정">${avatar(S.me)}</button></header>`
// SF Symbols 느낌의 단순한 채운 아이콘
const ICONS = {
  home: '<path d="M11.3 3.3a1 1 0 0 1 1.4 0l8 7.2a1 1 0 0 1 .3.7V20a1 1 0 0 1-1 1h-5v-5.5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1V21H4a1 1 0 0 1-1-1v-8.8a1 1 0 0 1 .3-.7z"/>',
  record: '<path fill-rule="evenodd" d="M7 2.5a1 1 0 0 1 1 1V4h8v-.5a1 1 0 1 1 2 0V4h.5A2.5 2.5 0 0 1 21 6.5v12a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-12A2.5 2.5 0 0 1 5.5 4H6v-.5a1 1 0 0 1 1-1zM5 9v9.5c0 .3.2.5.5.5h13c.3 0 .5-.2.5-.5V9z"/><rect x="7" y="11.5" width="3" height="3" rx=".8"/><rect x="14" y="11.5" width="3" height="3" rx=".8"/>',
  graph: '<path d="M3.5 17.5 9 12l4 4 7.5-8.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5 7.5h5v5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  photos: '<path fill-rule="evenodd" d="M5.5 4A2.5 2.5 0 0 0 3 6.5v11A2.5 2.5 0 0 0 5.5 20h13a2.5 2.5 0 0 0 2.5-2.5v-11A2.5 2.5 0 0 0 18.5 4zm3 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM5 17.2l4.2-4.2 2.8 2.8 3.6-4.1L19 15.4v1.8c0 .5-.3.8-.8.8H5.8c-.5 0-.8-.3-.8-.8z"/>',
  reward: '<path d="M4 11.5h7.2V21H5a1 1 0 0 1-1-1zm8.8 0H20V20a1 1 0 0 1-1 1h-6.2zM3 7.5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1V10H3z"/><path d="M12 6.5S10.6 2.6 8.2 3.3C6.6 3.8 7.3 6.5 9.3 6.5zm0 0s1.4-3.9 3.8-3.2c1.6.5.9 3.2-1.1 3.2z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
}
const TABS = [['home', '요약'], ['record', '기록'], ['graph', '그래프'], ['photos', '사진'], ['reward', '보상']]

// ---------- 화면: 로그인 / 선택 / 비밀번호 / 처음 설정 ----------
function vLogin() {
  return `<div class="full">${appIcon('app-icon')}<h1>이지 다이어트</h1>
  <p class="sub">이 기기에서 처음 한 번만 커플 공용 계정으로 로그인해 주세요.</p>
  <div class="section"><label class="field"><span>이메일</span><input class="input" id="lgE" type="email" autocomplete="username"></label>
  <label class="field"><span>비밀번호</span><input class="input" id="lgP" type="password" autocomplete="current-password"></label></div>
  <div class="spacer"></div><button class="btn" data-a="login">로그인</button></div>`
}

const wa = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c < 0 || c > 11171 || c % 28 === 0 ? '와' : '과' }
// 받침에 맞는 '로/으로' (ㄹ 받침은 '로')
const ro = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; if (c < 0 || c > 11171) return '로'; const j = c % 28; return j === 0 || j === 8 ? '로' : '으로' }
// 인트로: 화면을 두 사람의 색으로 반씩 나눠요. 내 쪽을 눌러 들어가요.
function vPick() {
  const half = (p, pos) => {
    const c = prof(p)?.color || PALETTE[p === 'ire' ? 26 : 29]
    return `<button class="half ${pos}" data-a="pick" data-p="${p}" style="background:${c};color:${ink(c)}" aria-label="${esc(nick(p))}${ro(nick(p))} 들어가기">
      <span class="half-name">${esc(nick(p))}</span><span class="half-sub">${prof(p)?.pinHash ? '들어가기' : '처음 시작하기'}</span></button>`
  }
  return `<div class="intro">${half('ire', 'top')}
    <div class="seam">${appIcon('')}<b>이지 다이어트</b></div>
    ${half('jieun', 'bottom')}${sb ? '' : '<p class="demo">데모 모드: 기록이 이 기기에만 저장돼요 <button class="link sm" data-a="sample">샘플 데이터 채우기</button></p>'}</div>`
}

function vPin(title, subText, p, shake) {
  return `<div class="full center tinted"><div style="display:flex;justify-content:center">${avatar(p, true)}</div>
  <h2 style="margin-top:20px">${title}</h2><p class="sub" style="margin:0">${subText}</p>
  <div class="dots ${shake ? 'shake' : ''}" aria-label="${S.pin.length}자리 입력됨">${[0, 1, 2, 3].map(i => `<i class="${i < S.pin.length ? 'on' : ''}"></i>`).join('')}</div>
  <div class="spacer"></div>
  <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-a="key" data-k="${k}">${k}</button>`).join('')}
    <button class="k-plain" data-a="toPick">${S.ob?.back ? '취소' : '다른 사람'}</button><button data-a="key" data-k="0">0</button><button class="k-plain" data-a="key" data-k="⌫">삭제</button></div></div>`
}

function vOb() {
  const { p, steps, i, d } = S.ob
  const step = steps[i]
  if (step === 'pin') return vPin('비밀번호 4자리를 정해 주세요', '앱을 열 때마다 물어볼게요', p)
  if (step === 'pin2') return vPin('한 번 더 입력해 주세요', '확인을 위해서예요', p)
  const wrap = (h, body, btn = '다음') => `<div class="full tinted"><p class="muted">${i + 1} / ${steps.length}</p><h1>${h}</h1>${body}<div class="spacer"></div><button class="btn" data-a="obNext">${btn}</button></div>`
  if (step === 'nick') return wrap('뭐라고 불러드릴까요?', `<div class="section"><input class="input" id="obNick" maxlength="10" value="${esc(d.nickname || nick(p))}"></div>`)
  if (step === 'color') {
    d.color ||= PALETTE[p === 'ire' ? 26 : 29]
    return wrap('나의 색을 골라 주세요', `<p class="sub">그래프와 프로필에 쓰여요. 설정에서 언제든 바꿀 수 있어요.</p>
      <div class="section" style="display:flex;justify-content:center"><span class="avatar lg" id="colorPrev" style="background:${d.color};color:${ink(d.color)}">${esc(d.nickname[0])}</span></div>
      <div class="section">${palette(d.color)}</div>`)
  }
  return wrap('몸 정보를 알려 주세요', `<p class="sub">목표 체중은 설정에서 언제든 바꿀 수 있어요.</p><div class="section">
    <label class="field"><span>키</span><div class="input-unit" data-unit="cm"><input class="input" id="obH" type="number" inputmode="decimal" step="0.1"></div></label>
    <label class="field"><span>지금 체중</span><div class="input-unit" data-unit="kg"><input class="input" id="obS" type="number" inputmode="decimal" step="0.1"></div></label>
    <label class="field"><span>목표 체중</span><div class="input-unit" data-unit="kg"><input class="input" id="obT" type="number" inputmode="decimal" step="0.1"></div></label></div>`, '시작하기')
}

function startOb(p, steps, back) { S.ob = { p, steps, i: 0, d: {}, back }; S.pin = ''; S.screen = 'ob'; S.pinCb = obPin }
async function obPin(pin) {
  const ob = S.ob
  if (ob.steps[ob.i] === 'pin') { ob.d.pin = pin; ob.i++ }
  else if (pin === ob.d.pin) return obNextStep()
  else { toast('비밀번호가 달라요. 다시 정해 주세요'); ob.i = 0 }
  S.pin = ''
  render()
}
async function obNextStep() {
  const ob = S.ob
  if (++ob.i < ob.steps.length) { S.pin = ''; return render() }
  const { p, d } = ob
  const cur = prof(p) || {}
  const data = { ...cur, ...d, createdAt: cur.createdAt || today() }
  delete data.pin
  if (d.pin) data.pinHash = await hash(p, d.pin)
  await db.put('profile:' + p, 'profile', data)
  if (!couple()) await db.put('meta:couple', 'meta', { startDate: today() })
  if (d.startWeight && !entryOf(p, today())) await db.put(`entry:${p}:${today()}`, 'entry', { person: p, date: today(), weight: d.startWeight })
  S.ob = null
  if (ob.back) toast('비밀번호를 바꿨어요')
  enter(p)
}

function enter(p) {
  S.me = p; S.screen = 'app'; S.view = null; S.pin = ''; S.fails = 0
  render()
  run(async () => { await checkRewards(); render(false) })
}

function lock(p) {
  closeSheet()
  S.screen = 'lock'; S.lockP = p; S.pin = ''
  S.pinCb = async pin => {
    if (await hash(p, pin) === prof(p)?.pinHash) return enter(p)
    S.fails++
    S.pin = ''
    if (S.fails >= 5) { S.lockUntil = Date.now() + 30000; S.fails = 0; toast('5번 틀렸어요. 30초 뒤에 다시 시도해 주세요', 3000) }
    render(false, true)
  }
}

// ---------- 화면: 요약(홈) ----------
function vHome() {
  const me = S.me, dd = ddaysFor(me)
  const order = [...dd.filter(d => d.end >= today()), ...dd.filter(d => d.end < today()).reverse()]
  return `<div class="home-top">${nav('')}${hero()}</div>${notices()}
  <div class="section"><div class="sec-h"><h2>D-DAY</h2><button class="link sm" data-a="ddayNew">추가</button></div>
    ${order.length ? `<div class="dd-carousel" id="ddCar">${order.map(ddayHero).join('')}</div>${order.length > 1 ? `<div class="dd-dots" aria-hidden="true">${order.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}`
      : '<button class="card dday-hero empty" data-a="ddayNew"><div class="dday-num">D-?</div><div class="dday-title">목표일을 정해 보세요</div></button>'}</div>
  <div class="section"><h2>함께</h2>${together()}</div>`
}

// ---------- 체중계 눈금 ----------
const TICK = 8 // 0.1kg당 픽셀
function hero() {
  const me = S.me, pr = prof(me), e = entryOf(me, today()), cur = latestW(me)
  const saved = e?.weight ?? null, v = S.rulerV ?? saved ?? cur
  const lo = Math.floor(Math.min(pr.startWeight, pr.targetWeight, cur) - 4), hi = Math.ceil(Math.max(pr.startWeight, pr.targetWeight, cur) + 4)
  S.ruler = { lo, hi }
  let ticks = ''
  for (let i = lo * 10; i <= hi * 10; i++) ticks += `<i class="t${i % 10 === 0 ? ' maj' : i % 5 === 0 ? ' mid' : ''}">${i % 10 === 0 ? `<b>${i / 10}</b>` : ''}</i>`
  const mk = (w, label, cls) => `<span class="mk ${cls}" style="--x:${Math.round((w - lo) * 10) * TICK + TICK / 2}px">${label}</span>`
  const left = r1(cur - pr.targetWeight), st = streakInfo(recordDates(me))
  return `<div class="hero-w"><div class="scale">
    <div class="lcd"><div class="w-num ${saved == null && S.rulerV == null ? 'pending' : ''}" id="heroW">${v}<small>kg</small></div>
    <p class="w-note" id="heroNote">${heroNote(v)}</p></div>
    <div class="ruler-wrap"><div class="ruler" id="ruler" data-v="${v}" role="slider" aria-label="오늘 체중" aria-valuemin="${lo}" aria-valuemax="${hi}" aria-valuenow="${v}" tabindex="0">
      <div class="track">${mk(pr.startWeight, '시작', '')}${mk(pr.targetWeight, '목표', 'goal')}<span class="pad"></span>${ticks}<span class="pad"></span></div></div><i class="needle"></i></div>
    <div class="between w-foot"><span>${left > 0 ? `목표까지 ${left}kg` : '목표 도달'}${st.now ? ` · ${st.now}일째 기록 중` : ''}</span><button class="link sm" data-a="typeW">직접 입력</button></div></div>
    <div class="btns gap"><button class="btn" id="heroSave" data-a="rulerSave" ${S.rulerV == null && saved != null ? 'hidden' : ''}>${saveLabel(v)}</button></div>
    <button class="btn plain gap" data-a="${saved != null ? 'dayOpen' : 'entryForm'}" data-d="${today()}">${saved != null ? '오늘 기록하기' : '식단과 컨디션도 기록하기'}</button>
  </div>`
}
function heroNote(v) {
  const me = S.me, saved = entryOf(me, today())?.weight
  if (S.rulerV == null && saved == null) return '눈금을 밀어 오늘 체중을 맞춰 주세요'
  const prev = weights(me).filter(x => x.date < today()).at(-1)
  if (!prev) return '첫 기록이에요'
  const d = r1(v - prev.weight)
  return d < 0 ? `<span class="good">지난 기록보다 ${-d}kg 빠졌어요</span>` : d > 0 ? `지난 기록보다 ${d}kg 늘었어요` : '지난 기록과 같아요'
}
const saveLabel = v => `${v}kg${entryOf(S.me, today())?.weight != null ? '으로 고치기' : ' 기록하기'}`
// 햅틱: 안드로이드는 진동 API, 아이폰(iOS 18+)은 스위치 체크박스를 누를 때 나는 시스템 햅틱을 빌려 써요.
// shortcut: iOS 웹은 햅틱 세기를 정할 수 없어서 늘 같은 '톡' 한 번이에요. 더 센 진동은 네이티브 앱에서만 가능해요.
// iOS 18+는 스위치 체크박스를 누를 때 나는 시스템 햅틱을 빌려 써요(매번 새로 만들어 누르고 지워야 해요).
// shortcut: iOS 웹은 손가락 동작(탭·손 뗌) 안에서만 햅틱이 확실히 나고 세기도 못 정해요. 드래그 중 매 눈금은 시스템이 막을 수 있어요.
function haptic(strong) {
  if (navigator.vibrate) { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(strong ? 35 : 15); return }
  const l = document.createElement('label')
  l.setAttribute('aria-hidden', 'true')
  l.style.display = 'none'
  l.innerHTML = '<input type="checkbox" switch>'
  document.head.append(l)
  l.click()
  l.remove()
}
function initCarousel() {
  const c = $('#ddCar'), dots = document.querySelectorAll('.dd-dots i')
  if (!c || !dots.length) return
  c.onscroll = () => { const i = Math.round(c.scrollLeft / (c.firstElementChild.offsetWidth + 12)); dots.forEach((d, j) => d.classList.toggle('on', i === j)) }
}
function initRuler() {
  const r = $('#ruler')
  if (!r) return
  r.style.setProperty('--pad', r.clientWidth / 2 - TICK / 2 + 'px')
  void r.offsetWidth // 여백이 적용된 뒤에 위치를 맞춰요
  r.scrollLeft = Math.round((+r.dataset.v - S.ruler.lo) * 10) * TICK
  let raf, touched = false // 사람이 직접 밀었을 때만 값을 바꿔요
  for (const ev of ['pointerdown', 'touchstart', 'wheel', 'keydown']) r.addEventListener(ev, () => { touched = true }, { passive: true })
  r.addEventListener('touchend', () => haptic(true), { passive: true })
  r.onscroll = () => {
    if (!touched) return
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => {
      const v = r1(S.ruler.lo + Math.round(r.scrollLeft / TICK) / 10)
      if (v === S.rulerV) return
      haptic(Math.round(v * 10) % 10 === 0) // 1kg 눈금에서는 더 세게(안드로이드)
      S.rulerV = v
      $('#heroW').innerHTML = `${v}<small>kg</small>`
      $('#heroW').classList.remove('pending')
      $('#heroNote').innerHTML = heroNote(v)
      r.setAttribute('aria-valuenow', v)
      const b = $('#heroSave'); b.hidden = v === entryOf(S.me, today())?.weight; b.textContent = saveLabel(v)
    })
  }
  r.onpointerdown = e => {
    if (e.pointerType !== 'mouse') return // 손가락은 기본 스크롤이 처리해요
    const x0 = e.clientX, s0 = r.scrollLeft
    r.style.scrollSnapType = 'none'
    try { r.setPointerCapture(e.pointerId) } catch {}
    r.onpointermove = m => { r.scrollLeft = s0 - (m.clientX - x0) }
    r.onpointerup = () => {
      r.onpointermove = r.onpointerup = null
      r.scrollTo({ left: Math.round(r.scrollLeft / TICK) * TICK, behavior: 'smooth' })
      setTimeout(() => (r.style.scrollSnapType = ''), 400)
    }
  }
  r.onkeydown = e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); r.scrollBy({ left: k * TICK, behavior: 'smooth' }) } }
}

const pendingForMe = () => all('knock').some(k => k.to === S.me && k.status === 'pending') || all('req').some(r => r.to === S.me && r.status === 'pending')

function notices() {
  const me = S.me
  const knocks = all('knock').filter(k => k.to === me && k.status === 'pending')
  const reqs = all('req').filter(r => r.to === me && r.status === 'pending')
  return knocks.map(k => `<div class="card notice"><div class="card-h"><span class="card-t">똑똑</span><span class="card-r">${esc(nick(k.from))}</span></div>
    <p style="margin:0 0 12px">${esc(nick(k.from))}님이 내 기록을 ${KNOCK_MIN}분 동안 보고 싶어해요.</p>
    <div class="btns"><button class="btn plain" data-a="knockNo" data-id="${k.id}">다음에</button><button class="btn" data-a="knockOk" data-id="${k.id}">문 열어주기</button></div></div>`).join('') +
    reqs.map(r => { const d = items.get(r.ddayId)?.data
      return `<div class="card notice"><div class="card-h"><span class="card-t">D-DAY 변경 요청</span><span class="card-r">${esc(nick(r.from))}</span></div>
      <p style="margin:0 0 4px">'${esc(d?.title)}' → '${esc(r.title)}'</p><p class="muted" style="margin:0 0 12px">${fmtD(r.start)} ~ ${fmtD(r.end)}</p>
      <div class="btns"><button class="btn plain" data-a="reqNo" data-id="${r.id}">거절</button><button class="btn" data-a="reqOk" data-id="${r.id}">허락</button></div></div>` }).join('')
}

const ddaysFor = p => all('dday').filter(d => d.scope === 'couple' || d.owner === p).sort((a, b) => (a.end < b.end ? -1 : 1))
// 가장 가까운 D-DAY를 크게 보여줘요
function ddayHero(d) {
  const left = diffDays(today(), d.end), total = Math.max(1, diffDays(d.start, d.end)), passed = Math.min(total, Math.max(0, diffDays(d.start, today())))
  const dots = d.scope === 'couple' ? ['ire', 'jieun'] : [d.owner]
  return `<button class="card dday-hero cal-page" data-a="ddayOpen" data-id="${d.id}"><span class="cal-rings" aria-hidden="true"><i></i><i></i></span>
    <div class="cal-band"><span class="row" style="gap:8px"><span class="who-dots">${dots.map(p => `<i style="background:${deep(color(p))}"></i>`).join('')}</span>${d.scope === 'couple' ? '함께' : '나만'}</span><span>${left < 0 ? '결산 보기' : `${passed + 1}일째`}</span></div><div class="cal-body">
    <div class="dday-num num">${left > 0 ? `D-${left}` : left === 0 ? 'D-DAY' : '완료'}</div>
    <div class="dday-title">${esc(d.title)}</div>
    <div class="bar" style="margin-top:16px"><i style="--p:${Math.min(100, Math.max(0, (passed / total) * 100))}"></i></div>
    <div class="between muted" style="margin-top:8px"><span>${fmtD(d.start)}</span><span>${fmtD(d.end)}</span></div></div></button>`
}

function together() {
  const st = couple()?.startDate, o = other(S.me), on = esc(nick(o))
  let rows = ''
  if (st) {
    const n = periods().length, next = addDays(st, SETTLE_DAYS * (n + 1)), left = diffDays(today(), next)
    const isDay = n > 0 && diffDays(st, today()) % SETTLE_DAYS === 0
    const right = isDay ? '<span class="badge-butter">오늘 정산데이</span>' : `<b>${n + 1}차까지 ${left}일<small>${SETTLE_DAYS}일 단위</small></b>`
    rows += n ? `<button class="li chev" data-a="settleList"><span>다이어트 정산서</span>${right}</button>` : `<div class="li"><span>다이어트 정산서</span>${right}</div>`
  }
  if (prof(o)) {
    const k = myKnock(), vl = visitLeft()
    if (vl > 0) rows += `<button class="li chev" data-a="visit"><span>${on}님 기록 보기</span><b>${Math.ceil(vl)}분 남음</b></button>`
    else if (k?.status === 'pending') rows += `<button class="li" data-a="knockCancel" data-id="${k.id}"><span>똑똑, ${on}님을 기다리는 중</span><b style="color:var(--blue)">취소</b></button>`
    else rows += `<button class="li chev" data-a="knock"><span>똑똑 두드리기</span><b>${k?.status === 'denied' && Date.now() - k.at < 864e5 ? '지난번엔 다음에 보재요' : `${on}님 기록 보기`}</b></button>`
  } else rows += `<div class="li"><span>똑똑 두드리기</span><b>${on}님이 아직 시작 전이에요</b></div>`
  return `<div class="list">${rows}</div>`
}

// ---------- 화면: 기록(캘린더) ----------
function visitBanner() {
  if (who() === S.me) return ''
  return `<div class="banner between"><span>${esc(nick(who()))}님의 기록 · ${Math.ceil(visitLeft())}분 남음</span><button class="link sm" data-a="visitEnd">내 기록</button></div>`
}

function vRecord() {
  const p = who()
  S.cal ||= [new Date().getFullYear(), new Date().getMonth()]
  const [Y, M] = S.cal
  const startW = new Date(Y, M, 1).getDay(), days = new Date(Y, M + 1, 0).getDate()
  const rec = new Set([...recordDates(p), ...photosOf(p).map(x => x.date)])
  let cells = WD.split('').map(w => `<div class="wd">${w}</div>`).join('') + '<span></span>'.repeat(startW)
  let count = 0
  for (let d = 1; d <= days; d++) {
    const ds = ymd(new Date(Y, M, d))
    if (rec.has(ds)) count++
    cells += `<button data-a="dayOpen" data-d="${ds}" class="${ds === today() ? 'today' : ''}${ds > today() ? ' future' : ''}${rec.has(ds) ? ' rec' : ''}" aria-label="${fmtD(ds)}${rec.has(ds) ? ', 기록 있음' : ''}"><span>${d}</span></button>`
  }
  return `${nav('기록')}${visitBanner()}<div class="card"><div class="between" style="margin:0 4px 12px">
    <h3 style="margin:0;font-size:20px">${Y}년 ${M + 1}월</h3><div class="row" style="gap:20px">
    <button class="link" style="font-size:24px" data-a="calMove" data-v="-1" aria-label="이전 달">‹</button><button class="link" style="font-size:24px" data-a="calMove" data-v="1" aria-label="다음 달">›</button></div></div>
    <div class="cal">${cells}</div></div>
    <p class="center muted gap">이번 달 ${count}일 기록 · 점이 있는 날을 눌러 보세요</p>`
}

function openDay(ds) {
  S.day = ds
  const p = who(), mine = p === S.me, e = entryOf(p, ds)
  const sel = photosOf(p, 'selfie').filter(x => x.date === ds), meal = photosOf(p, 'meal').filter(x => x.date === ds)
  const meals = MEALS.filter(([k]) => e?.meals?.[k])
  const strip = (list, kind) => `<div class="strip">${list.map(x => thumb(x)).join('')}${mine && ds <= today() ? `<button class="thumb add" data-a="addPhoto" data-d="${ds}" data-k="${kind}" aria-label="사진 추가">+</button>` : ''}</div>`
  let h = `<h2>${fmtD(ds)}${mine ? '' : ` · ${esc(nick(p))}`}</h2>`
  h += e ? `<div class="card"><div class="card-h"><span class="card-t">체중</span><span class="sub">${moodIcon(e.mood, 28)}</span></div><div class="big">${e.weight ?? '-'}<small>${e.weight ? 'kg' : ''}</small></div></div>
    ${meals.length || e.memo ? `<div class="list gap">${meals.map(([k, l]) => `<div class="li"><span>${l}</span><b style="text-align:right">${esc(e.meals[k])}</b></div>`).join('')}
      ${e.memo ? `<div class="li" style="display:block"><div class="muted">메모</div><div style="white-space:pre-wrap;margin-top:4px">${esc(e.memo)}</div></div>` : ''}</div>` : ''}`
    : '<div class="empty">이 날은 기록이 없어요</div>'
  if (mine || sel.length) h += `<div class="section"><h3>셀카</h3>${strip(sel, 'selfie')}</div>`
  if (mine || meal.length) h += `<div class="section"><h3>식단 사진</h3>${strip(meal, 'meal')}</div>`
  if (mine && ds <= today()) h += `<button class="btn section" data-a="entryForm" data-d="${ds}">기록하기</button>`
  sheet(h)
}

function entryForm(ds) {
  const e = entryOf(S.me, ds) || {}
  S.mood = e.mood || null
  sheet(`<h2>${fmtD(ds)}</h2>
    <label class="field"><span>체중</span><div class="input-unit" data-unit="kg"><input class="input" id="fW" type="number" inputmode="decimal" step="0.1" value="${e.weight ?? ''}" placeholder="0.0"></div></label>
    <div class="field"><span>컨디션</span><div class="emoji-pick">${MOODS.map(m => `<button data-a="mood" data-v="${m}" class="${m === S.mood ? 'on' : ''}" aria-label="${MOOD_LABEL[m]}">${moodIcon(m)}</button>`).join('')}</div></div>
    ${MEALS.map(([k, l]) => `<label class="field"><span>${l}</span><textarea class="input" id="fm_${k}" rows="1" placeholder="무엇을 먹었나요?">${esc(e.meals?.[k])}</textarea></label>`).join('')}
    <label class="field"><span>메모</span><textarea class="input" id="fMemo" rows="2" placeholder="오늘 하루는 어땠나요?">${esc(e.memo)}</textarea></label>
    <button class="btn" data-a="entrySave" data-d="${ds}">저장</button>`)
}

// ---------- 화면: 그래프 ----------
function vGraph() {
  const p = who(), pr = prof(p), c = deep(color(p)), pct = S.gMode === 'pct'
  const from = S.gRange ? addDays(today(), -S.gRange + 1) : '0000'
  const allW = weights(p), es = allW.filter(e => e.date >= from)
  const base = pr.startWeight
  const val = v => (pct ? r1(((v - base) / base) * 100) : v)
  const pts = es.map(e => ({ d: e.date, v: val(e.weight) }))
  const trend = movingAvg(allW).filter(t => t.d >= from).map(t => ({ d: t.d, v: val(t.v) }))
  const cur = latestW(p), low = allW.length ? Math.min(...allW.map(e => e.weight)) : cur
  const bmi = pr.height ? r1(cur / (pr.height / 100) ** 2) : null
  return `${nav('그래프')}${visitBanner()}<div class="card">${seg('gRange', S.gRange, [[7, '주'], [30, '월'], [90, '3개월'], [0, '전체']])}
    <div class="between" style="margin:16px 0 4px"><div><div class="muted">현재</div><div class="big">${val(cur)}<small>${pct ? '%' : 'kg'}</small></div></div>
    <div style="width:96px">${seg('gMode', S.gMode, [['kg', 'kg'], ['pct', '%']])}</div></div>
    <div style="margin-top:12px">${chart([{ color: c, pts: trend, dash: true }, { color: c, pts }], { target: val(pr.targetWeight), h: 230, notes: graphNotes(es, val) })}</div>
    <div class="legend"><span><i style="background:${c}"></i>체중</span><span><i style="background:${c};opacity:.3"></i>7일 평균</span><span><i style="background:var(--label3)"></i>목표</span></div></div>
    <p class="muted" style="margin:8px 4px 0">${pct ? '시작 체중 대비 변화율이에요.' : '옅은 선은 하루하루의 출렁임을 걸러낸 7일 평균이에요.'}</p>
    <div class="list section">
      <div class="li"><span>시작</span><b>${base}kg</b></div>
      <div class="li"><span>현재</span><b>${cur}kg</b></div>
      <div class="li"><span>변화</span><b class="${cur < base ? 'good' : ''}">${sign(cur - base)}kg (${sign(((cur - base) / base) * 100)}%)</b></div>
      <div class="li"><span>최저</span><b>${low}kg</b></div>
      ${bmi ? `<div class="li"><span>BMI</span><b>${bmi}</b></div>` : ''}
    </div>`
}

// 그래프가 이야기를 하게: 시작점과 최저점에 작은 주석
function graphNotes(es, val) {
  if (es.length < 3) return []
  const low = es.reduce((a, e) => (e.weight < a.weight ? e : a)), first = es[0], out = [{ d: first.date, v: val(first.weight), text: `시작 ${first.weight}` }]
  if (low !== es.at(-1) && low !== first) out.push({ d: low.date, v: val(low.weight), text: `최저 ${low.weight}, ${mdK(low.date)}`, below: true })
  return out
}

// ---------- 화면: 사진 ----------
function vPhotos() {
  const p = who(), mine = p === S.me, list = photosOf(p, S.pk)
  let h = `${nav('사진')}${visitBanner()}<div class="row"><div class="grow">${seg('pk', S.pk, [['selfie', '셀카'], ['meal', '식단']])}</div>${mine ? `<button class="btn sm" data-a="addPhoto" data-d="${today()}" data-k="${S.pk}">추가</button>` : ''}</div>`
  h += `<div class="section"><h2 style="padding:0 4px">${S.pk === 'selfie' ? '타임라인' : '식단 기록'}</h2>`
  h += list.length ? `<div class="grid3">${[...list].reverse().map(x => thumb(x, md(x.date))).join('')}</div>` : `<div class="empty">아직 사진이 없어요</div>`
  h += '</div>'
  if (S.pk === 'selfie' && list.length >= 2) {
    const ids = list.map(x => x.id)
    if (!ids.includes(S.cmpA)) S.cmpA = ids[0]
    if (!ids.includes(S.cmpB)) S.cmpB = ids.at(-1)
    const A = items.get(S.cmpA).data, B = items.get(S.cmpB).data
    const sel = (key, curId, label) => `<label class="grow"><span class="muted" style="display:block;margin:0 4px 8px">${label}</span><select class="input" data-c="${key}">${list.map(x => `<option value="${x.id}" ${x.id === curId ? 'selected' : ''}>${mdK(x.date)}</option>`).join('')}</select></label>`
    h += `<div class="section"><h2 style="padding:0 4px">변화 비교</h2><div class="cmp"><img data-p="${esc(A.path)}" alt="이전 사진"><div class="after"><img data-p="${esc(B.path)}" alt="이후 사진"></div><i class="handle"></i>
      <span class="lab" style="left:10px">이전</span><span class="lab" style="right:10px">이후</span><input type="range" min="0" max="100" value="50" data-c="cmp" aria-label="비교 슬라이더"></div>
      <div class="btns gap">${sel('cmpA', S.cmpA, '이전')}${sel('cmpB', S.cmpB, '이후')}</div></div>`
  }
  return h
}

// ---------- 화면: 보상 ----------
function rewardState(r) {
  const u = r.unlocked || {}, me = S.me
  if (r.scope === 'solo') return u[me] ? 'done' : 'locked'
  return u[me] && u[other(me)] ? 'done' : u[me] ? 'wait' : 'locked'
}

// 보상: 진행 중(아직 다 안 열림) / 받을 차례(열렸고 아직 안 받음) / 완료(받음)
// 보상: 진행 중(아직 다 안 열림) / 받을 차례(열렸고 아직 안 받음) / 완료(받음). 하나하나가 절취선 있는 쿠폰이에요.
function vRewards() {
  const me = S.me, o = other(me)
  const list = all('reward').filter(r => r.scope === 'couple' || r.owner === me)
  const unlockedAt = r => Math.max(...Object.values(r.unlocked))
  const going = list.filter(r => rewardState(r) !== 'done')
  const ready = list.filter(r => rewardState(r) === 'done' && !r.doneAt).sort((a, b) => unlockedAt(b) - unlockedAt(a))
  const done = list.filter(r => rewardState(r) === 'done' && r.doneAt).sort((a, b) => b.doneAt - a.doneAt)
  if (!['locked', 'ready', 'done'].includes(S.rTab)) S.rTab = 'locked'
  const canDel = r => r.creator === me || r.owner === me
  const head = r => `<div class="rw-title"><b>${esc(r.title)}</b>${scopeLabel(r)}</div><div class="muted">${rLabel(r)}</div>`
  const bar = (g, who) => `<div class="bar" ${who ? `style="--me-deep:${deep(color(who))}"` : ''}><i style="--p:${Math.min(100, Math.max(0, g.ratio * 100))}"></i></div>`
  const foot = (text, r) => `<div class="rw-foot"><span class="muted">${text}</span>${canDel(r) ? `<button class="link sm rw-del" data-a="rewardDel" data-id="${r.id}">삭제</button>` : ''}</div>`
  const coupon = (r, state, body) => `<div class="cp-wrap"><div class="coupon ${state}"><div class="cp-stub"><span>${esc(r.emoji)}</span></div><div class="cp-body">${head(r)}${body}</div>${state === 'done' ? '<i class="stamp" aria-hidden="true">받음</i>' : ''}</div></div>`
  let h = `${nav('보상')}${seg('rTab', S.rTab, [['locked', `진행 중 ${going.length}`], ['ready', `받을 차례 ${ready.length}`], ['done', `완료 ${done.length}`]])}<div class="gap"></div>`
  if (S.rTab === 'locked') {
    h += going.length ? going.map(r => {
      const waiting = rewardState(r) === 'wait', g = prog(r, waiting ? o : me)
      const text = waiting ? `나는 열었어요. ${esc(nick(o))}님은 ${g.left}` : `${g.left}${r.scope === 'couple' && r.unlocked?.[o] ? `, ${esc(nick(o))}님은 이미 열었어요` : ''}`
      return coupon(r, waiting ? 'wait' : 'locked', `${bar(g, waiting ? o : null)}${foot(text, r)}`) }).join('')
      : '<div class="empty">진행 중인 보상이 없어요<br>아래에서 새 보상을 만들어 보세요</div>'
  } else if (S.rTab === 'ready') {
    h += ready.length ? ready.map(r => coupon(r, 'ready', `<button class="btn rw-get" data-a="rewardDone" data-id="${r.id}">보상 받았어요</button>${foot(`${mdK(ymd(new Date(unlockedAt(r))))} 열림`, r)}`)).join('')
      : '<div class="empty">받을 보상이 없어요</div>'
  } else {
    h += done.length ? done.map(r => coupon(r, 'done', `<div class="rw-foot"><button class="link sm" data-a="rewardDone" data-id="${r.id}" aria-label="${esc(r.title)} 받을 차례로 되돌리기">${mdK(ymd(new Date(r.doneAt)))} 받음</button></div>`)).join('')
      + '<p class="muted center gap">날짜를 누르면 받을 차례로 되돌릴 수 있어요</p>'
      : '<div class="empty">아직 받은 보상이 없어요</div>'
  }
  return h + (S.rTab === 'locked' ? `<button class="btn gap" data-a="rewardNew">보상 만들기</button>` : '')
}

function rewardForm() {
  S.rf = { emoji: EMOJIS[0], type: 'kg', scope: 'solo' }
  sheet(rewardFormHtml())
}
function rewardFormHtml() {
  const f = S.rf
  return `<h2>보상 만들기</h2><div class="field"><span>아이콘</span><div class="emoji-pick">${EMOJIS.map(e => `<button data-a="rfEmoji" data-v="${e}" class="${e === f.emoji ? 'on' : ''}">${e}</button>`).join('')}</div></div>
    <label class="field"><span>이름</span><input class="input" id="rfT" maxlength="30" placeholder="예) 소고기 먹기" value="${esc(f.title)}"></label>
    <div class="field"><span>대상</span>${seg('rfScope', f.scope, [['solo', '나만'], ['couple', '함께']])}</div>
    <div class="field"><span>기준</span>${seg('rfType', f.type, Object.entries(RTYPES))}</div>
    ${f.type === 'goal' ? '' : `<label class="field"><span>${f.type === 'streak' ? '며칠 연속 기록하면' : '얼마나 빼면'}</span><div class="input-unit" data-unit="${f.type === 'kg' ? 'kg' : f.type === 'pct' ? '%' : '일'}"><input class="input" id="rfV" type="number" inputmode="decimal" step="0.1" value="${f.value ?? ''}"></div></label>`}
    <p class="muted" style="margin:0 4px 16px">${f.scope === 'couple' ? '둘 다 달성해야 완전히 열려요. ' : ''}${f.type === 'goal' ? '설정한 목표 체중에 도달하면 열려요. ' : '시작 체중을 기준으로 해요. '}한 번 열린 보상은 다시 잠기지 않아요.</p>
    <button class="btn" data-a="rewardSave">만들기</button>`
}

// ---------- D-DAY ----------
function ddayForm(id) {
  const d = id ? items.get(id).data : { start: today(), end: addDays(today(), 99), scope: 'couple' }
  S.ddScope = d.scope
  const req = id && d.scope === 'couple' && d.creator !== S.me
  sheet(`<h2>${id ? (req ? '변경 요청' : 'D-DAY 수정') : 'D-DAY 추가'}</h2>
    ${req ? `<p class="muted" style="margin:0 4px 16px">결정권은 ${esc(nick(d.creator))}님에게 있어요. 허락받으면 바뀌어요.</p>` : ''}
    <label class="field"><span>이름</span><input class="input" id="ddT" maxlength="20" placeholder="예) 바디프로필 촬영" value="${esc(d.title)}"></label>
    <label class="field"><span>시작일</span><input class="input" id="ddS" type="date" value="${d.start}"></label>
    <label class="field"><span>목표일</span><input class="input" id="ddE" type="date" value="${d.end}"></label>
    ${id ? '' : `<div class="field"><span>대상</span>${seg('ddScope', S.ddScope, [['couple', '함께'], ['solo', '나만']])}<p class="muted" style="margin:8px 4px 0">함께 D-DAY는 만든 사람이 결정권을 가져요.</p></div>`}
    <button class="btn" data-a="ddaySave" data-id="${id || ''}">${req ? '허락 요청하기' : '저장'}</button>`)
}

function ddayOpen(id) {
  const d = items.get(id).data, me = S.me
  const left = diffDays(today(), d.end), ended = left < 0
  const owner = d.scope === 'couple' ? d.creator === me : d.owner === me
  sheet(`${scopeLabel(d)}<h1 style="margin-top:8px">${esc(d.title)}</h1><div class="big huge" style="margin-top:8px">${left > 0 ? `D-${left}` : left === 0 ? 'D-DAY' : '완료'}</div>
    <div class="list section">
      <div class="li"><span>기간</span><b>${fmtD(d.start)} ~ ${fmtD(d.end)}</b></div>
      <div class="li"><span>총</span><b>${diffDays(d.start, d.end) + 1}일</b></div>
      ${d.scope === 'couple' ? `<div class="li"><span>결정권</span><b>${esc(nick(d.creator))}</b></div>` : ''}</div>
    <div class="stack section">
      <button class="btn" data-a="ddayReport" data-id="${id}">${ended ? '결산 보고서' : '중간 결산 보기'}</button>
      <button class="btn gray" data-a="ddayEdit" data-id="${id}">${owner ? '수정' : '변경 요청'}</button>
      ${owner ? `<button class="btn red" data-a="ddayDel" data-id="${id}">삭제</button>` : ''}</div>`)
}

// ---------- 보고서 (정산서 / 결산) ----------
function openReport(o) {
  const persons = o.persons.filter(p => prof(p))
  S.rep = { ...o, persons, tab: persons.length > 1 ? 'couple' : persons[0], mode: 'kg' }
  renderReport()
}
function renderReport() {
  S.drawNow = true
  const R = S.rep
  const tabs = R.persons.length > 1 ? `<div class="gap">${seg('repTab', R.tab, [['couple', '커플'], ...R.persons.map(p => [p, esc(nick(p))])])}</div>` : ''
  sheet(`<h1>${esc(R.title)}</h1><p class="sub" style="margin:4px 0 0">${fmtD(R.from)} ~ ${fmtD(R.to)}, ${diffDays(R.from, R.to) + 1}일 단위</p>
    ${tabs}<div id="repBody" class="gap rep-in">${reportBody()}</div>`, true)
  setTimeout(() => countUp($('#repBody') || $('#sheet')), 150)
}
const reportBody = () => (S.rep.tab === 'couple' ? coupleReport() : personReport(S.rep.tab))
// 탭을 바꿀 때는 시트 전체가 아니라 내용만 바꿔요. 화면 전체를 찍는 전환 효과를 쓰지 않아 끊기지 않아요.
function paintReport(soft) {
  const body = $('#repBody')
  if (!body) return renderReport()
  S.drawNow = true
  body.innerHTML = reportBody()
  if (!soft) { body.classList.remove('rep-in'); void body.offsetWidth; body.classList.add('rep-in') }
  settleSegs(body)
  run(() => hydrate(body))
  if (!soft) requestAnimationFrame(() => countUp(body))
}
// 결과 숫자가 0에서부터 차오르는 한 번의 순간
function countUp(root) {
  if (reduced()) return
  root.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count, t0 = performance.now(), dur = 1800
    const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 4; el.textContent = sign(r1(to * e)); if (k < 1) requestAnimationFrame(step) }
    el.textContent = '0'
    requestAnimationFrame(step)
  })
}
const countNum = v => (v == null ? '—' : `<span data-count="${v}">${sign(v)}</span><small>kg</small>`)
const tones = c => [accentOf(c), 'var(--tick)', 'color-mix(in srgb, var(--tick) 50%, transparent)'] // 하나만 이끌고 나머지는 회색

// 성과 링 세 개 (바깥부터 목표 달성, 기록률, 연속 기록)
function rings(list, size = 140) {
  const R = [58, 42, 26]
  return `<svg class="rings" viewBox="0 0 140 140" width="${size}" height="${size}" aria-hidden="true">${list.map(([pct, , , col], i) =>
    `<circle cx="70" cy="70" r="${R[i]}" fill="none" stroke="${col}" stroke-opacity=".18" stroke-width="13"/>
     <circle class="ring-arc" pathLength="100" cx="70" cy="70" r="${R[i]}" fill="none" stroke="${col}" stroke-width="13" stroke-linecap="round" transform="rotate(-90 70 70)"
       style="--off:${100 - Math.min(100, Math.max(0, pct))};animation-delay:${0.2 + i * 0.25}s"/>`).join('')}</svg>`
}
function ringStats(p, s) {
  return [[s.goal ?? 0, '목표 달성', `${s.goal ?? 0}%`], [Math.round((s.recDays / s.total) * 100), '기록률', `${Math.round((s.recDays / s.total) * 100)}%`], [Math.round(Math.min(1, s.best / Math.min(s.total, 30)) * 100), '최장 연속', `${s.best}일`]]
    .map((r, i) => [...r, tones(color(p))[i]])
}

const headline = ch => (ch == null ? '이번 기간 기록이 없어요' : ch < 0 ? `${-ch}kg 감량 성공` : ch === 0 ? '체중 유지 성공' : `${ch}kg 늘었어요`)

// 감량했을 때 한 번 터지는 축하 조각
function confetti() {
  if (reduced()) return ''
  let seed = 3
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const cols = ['var(--butter)', '#FFFFFF', 'var(--hi)', 'color-mix(in srgb, var(--butter) 60%, #fff)']
  return `<div class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) =>
    `<i style="--x:${(rnd() * 100).toFixed(1)}%;--d:${(0.15 + rnd() * 0.5).toFixed(2)}s;--y:${(220 + rnd() * 160).toFixed(0)}px;--r:${(rnd() * 360).toFixed(0)}deg;--c:${cols[i % 4]}"></i>`).join('')}</div>`
}

function personReport(p) {
  const R = S.rep, s = stats(p, R.from, R.to), pr = prof(p), c = color(p), ac = accentOf(c), sel = s.selfies, rs = ringStats(p, s)
  const [h0, s0] = hsl(c), paperInk = `hsl(${h0},${Math.max(s0, 50)}%,36%)` // 영수증은 늘 흰 종이라 진한 색
  const rec = new Set(recordDates(p)), end = R.to < today() ? R.to : today()
  const bars = Array.from({ length: diffDays(R.from, R.to) + 1 }, (_, i) => addDays(R.from, i)).map(d => `<i class="${rec.has(d) ? 'on' : d > end ? 'off' : ''}"></i>`).join('')
  const row = (k, v) => `<div class="rc-row"><span>${k}</span><i></i><b>${v}</b></div>`
  return `<section class="receipt-wrap" style="--pi:${paperInk}">${s.change < 0 ? confetti() : ''}<div class="receipt">
    <div class="rc-head"><b>이지 다이어트</b><span>${esc(nick(p))}의 다이어트 정산서</span><small>${esc(R.kicker)}, ${mdK(R.from)} ~ ${mdK(R.to)}</small></div>
    <div class="rc-rows">${row('시작 체중', s.first != null ? `${s.first}kg` : '—')}${row('마지막 체중', s.last != null ? `${s.last}kg` : '—')}${row('기록한 날', `${s.recDays}/${s.total}일`)}${row('최장 연속', `${s.best}일`)}${row('목표 달성', `${s.goal ?? 0}%`)}${row('연 보상', `${s.rewards.length}개`)}</div>
    <div class="rc-total"><span>${headline(s.change)}</span><b>${countNum(s.change)}</b></div>
    <div class="rc-bar" aria-label="기간 중 기록한 날 ${s.recDays}일">${bars}</div>
    <div class="rc-thanks">${esc(nick(other(p)))}${wa(nick(other(p)))} 함께한 ${s.total}일</div></div></section>
  <section class="card gap rings-card">${rings(rs)}
    <div class="ring-legend">${rs.map(([, k, v, col]) => `<div><i style="background:${col}"></i><span>${k}</span><b class="num">${v}</b></div>`).join('')}</div></section>
  ${sel.length >= 2 ? `<section class="card gap"><div class="ba">${thumb(sel[0], md(sel[0].date))}${thumb(sel.at(-1), md(sel.at(-1).date))}</div></section>` : ''}
  ${s.rewards.length ? `<div class="gap">${s.rewards.map(r => `<span class="chip-butter">${esc(r.emoji)} ${esc(r.title)}</span>`).join('')}</div>` : ''}`
}

function coupleReport() {
  const R = S.rep, [a, b] = R.persons, pct = R.mode === 'pct'
  const sa = stats(a, R.from, R.to), sb2 = stats(b, R.from, R.to)
  const sum = sa.change == null && sb2.change == null ? null : r1((sa.change || 0) + (sb2.change || 0))
  const line = (p, s) => { const base = s.first; return { color: accentOf(color(p)), pts: s.es.map(e => ({ d: e.date, v: pct ? r1(((e.weight - base) / base) * 100) : e.weight })) } }
  const half = (p, s) => { const c = color(p)
    return `<div class="rs-half" style="background:${c};color:${ink(c)}"><span class="rs-name">${esc(nick(p))}</span><b class="rs-num num">${countNum(s.change)}</b>
      <span class="rs-meta">${headline(s.change)}</span></div>` }
  const cr = all('reward').filter(r => r.scope === 'couple' && rewardState(r) === 'done' && Math.max(...Object.values(r.unlocked)) >= toDate(R.from).getTime())
  const ringCol = (p, s) => { const rs = ringStats(p, s)
    return `<div class="rc-col">${rings(rs, 112)}<b>${esc(nick(p))}</b>${rs.map(([, k, v, col]) => `<div class="rc-row"><i style="background:${col}"></i>${k}<span class="num">${v}</span></div>`).join('')}</div>` }
  return `<section class="rep-split" style="--hi:#fff">${sum < 0 ? confetti() : ''}${half(a, sa)}
    <div class="rs-seam"><span>둘이 합쳐</span><b class="rs-sum num">${countNum(sum)}</b></div>
    ${half(b, sb2)}</section>
  <section class="card gap couple-rings">${ringCol(a, sa)}${ringCol(b, sb2)}</section>
  <div class="card gap"><div class="between" style="margin-bottom:12px"><span class="card-t" style="color:var(--label)">함께 본 체중</span><div style="width:96px">${seg('repMode', R.mode, [['kg', 'kg'], ['pct', '%']])}</div></div>
    ${chart([line(a, sa), line(b, sb2)])}
    <div class="legend">${[a, b].map(p => `<span><i style="background:${accentOf(color(p))}"></i>${esc(nick(p))}</span>`).join('')}</div></div>
  ${cr.length ? `<div class="gap">${cr.map(r => `<span class="chip-butter">${esc(r.emoji)} ${esc(r.title)}</span>`).join('')}</div>` : ''}`
}

// ---------- 설정 ----------
// 사진 저장 공간: Supabase 무료 1GB(두 사람 합계). 데모는 이 기기 저장소 약 5MB.
const STORAGE_LIMIT = sb ? 1024 ** 3 : 5 * 1024 ** 2
const photoBytes = x => x.size ?? (x.path?.startsWith('data:') ? x.path.length * 0.75 : 250e3) // 크기 기록이 없는 옛 사진은 250KB로 어림
const fmtBytes = b => (b >= 1024 ** 3 ? (b / 1024 ** 3).toFixed(2) + 'GB' : b >= 1024 ** 2 ? (b / 1024 ** 2).toFixed(1) + 'MB' : Math.round(b / 1024) + 'KB')
function storageCard() {
  const ps = all('photo'), used = ps.reduce((a, x) => a + photoBytes(x), 0), pct = (used / STORAGE_LIMIT) * 100
  return `<div class="section"><div class="field"><span>사진 저장 공간${sb ? '' : ' (데모: 이 기기)'}</span><div class="card">
    <div class="between"><b class="num" style="font-size:30px;font-weight:700;letter-spacing:-.04em">${pct > 0 && pct < 0.1 ? '0.1' : pct.toFixed(1)}<small style="font-size:17px">%</small></b><span class="muted">${fmtBytes(used)} / ${sb ? '1GB' : '약 5MB'}</span></div>
    <div class="bar gap" style="--me-deep:${pct > 85 ? 'var(--red)' : 'var(--accent)'}"><i style="--p:${Math.min(100, Math.max(0, Math.min(100, pct)))}"></i></div>
    <p class="muted" style="margin:12px 0 0">두 사람 사진 ${ps.length}장${ps.length ? `, 장당 평균 ${fmtBytes(used / ps.length)}` : ''}</p></div></div></div>`
}
function settings() {
  const pr = prof(S.me), t = localStorage.getItem('ez-theme') || 'system'
  S.color = pr.color
  sheet(`<div class="center">${avatar(S.me, true, 'colorPrev').replace('class="avatar lg"', 'class="avatar lg" style="margin:0 auto"')}<h2 style="margin:12px 0 0">${esc(pr.nickname)}</h2><div class="muted">${PEOPLE[S.me]}</div></div>
    <div class="section"><label class="field"><span>닉네임</span><input class="input" id="stN" maxlength="10" value="${esc(pr.nickname)}"></label>
    <div class="field"><span>프로필 색</span><div class="card">${palette(pr.color)}</div></div>
    <label class="field"><span>키</span><div class="input-unit" data-unit="cm"><input class="input" id="stH" type="number" inputmode="decimal" step="0.1" value="${pr.height ?? ''}"></div></label>
    <label class="field"><span>시작 체중</span><div class="input-unit" data-unit="kg"><input class="input" id="stS" type="number" inputmode="decimal" step="0.1" value="${pr.startWeight}"></div></label>
    <label class="field"><span>목표 체중</span><div class="input-unit" data-unit="kg"><input class="input" id="stT" type="number" inputmode="decimal" step="0.1" value="${pr.targetWeight}"></div></label>
    <button class="btn" data-a="setSave">저장</button></div>
    ${storageCard()}
    <div class="section"><div class="field"><span>화면 모드</span>${seg('theme', t, [['system', '자동'], ['light', '라이트'], ['dark', '다크']])}</div></div>
    <div class="list section">
      <button class="li chev" data-a="pinChange"><span>비밀번호 변경</span></button>
      <button class="li chev" data-a="lockNow"><span>잠그기 · 사용자 변경</span></button>
      ${sb ? '<button class="li" data-a="logout"><span style="color:var(--red)">이 기기에서 로그아웃</span></button>' : ''}</div>`)
}

const num = (id, lo, hi) => { const v = parseFloat($(id)?.value); return v >= lo && v <= hi ? r1(v) : null }

async function saveToday(w) {
  const e = entryOf(S.me, today()) || { person: S.me, date: today() }
  await db.put(`entry:${S.me}:${today()}`, 'entry', { ...e, weight: w })
  S.rulerV = null
  toast('오늘 체중을 기록했어요')
  await checkRewards()
  render()
}

// ---------- 샘플 데이터 (데모 모드 전용) ----------
// 폰에서 꽉 찬 상태를 둘러볼 수 있게 70일치 기록·사진·D-DAY·보상·요청을 만들어요. 비밀번호는 둘 다 1234.
function sampleImage(kind, person, k) {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = 300; c.height = 400
  if (kind === 'selfie') {
    const [h] = hsl(color(person))
    g.fillStyle = `hsl(${h},45%,86%)`; g.fillRect(0, 0, 300, 400)
    g.fillStyle = `hsl(${h},35%,40%)`
    g.beginPath(); g.arc(150, 130, 52, 0, 7); g.fill()
    const w = 150 - k * 6 // 시간이 지날수록 몸이 조금씩 가늘어져요
    g.beginPath(); g.roundRect(150 - w / 2, 200, w, 230, 60); g.fill()
  } else {
    g.fillStyle = '#EDE8E1'; g.fillRect(0, 0, 300, 400)
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(150, 200, 120, 0, 7); g.fill()
    const foods = [['#7BB661', 0], ['#E8A33D', 2.1], ['#C8553D', 4.2]]
    for (const [f, a] of foods) { g.fillStyle = f; g.beginPath(); g.arc(150 + Math.cos(a + k) * 50, 200 + Math.sin(a + k) * 50, 38, 0, 7); g.fill() }
  }
  return c.toDataURL('image/jpeg', 0.7)
}

async function seedSample() {
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const pick = a => a[Math.floor(rnd() * a.length)]
  const DAYS = 70, st = addDays(today(), -DAYS), rows = [], put = (id, kind, data) => rows.push({ id, kind, data })
  const ppl = { ire: { nickname: '이레', color: PALETTE[26], height: 178, startWeight: 82, targetWeight: 74, lose: 0.075 },
                jieun: { nickname: '지은', color: PALETTE[29], height: 163, startWeight: 60, targetWeight: 54, lose: 0.045 } }
  const B = ['그릭요거트와 블루베리', '오트밀', '삶은 달걀 두 개', '바나나 하나', '통밀 토스트'], L = ['닭가슴살 샐러드', '현미밥과 된장국', '포케', '쌀국수 반 그릇', '연어 샐러드'],
    D = ['두부 스테이크', '고구마와 닭가슴살', '샤브샤브', '곤약 비빔면', '소고기 미역국'], SN = ['아몬드 한 줌', '방울토마토', '프로틴 쉐이크', '']
  const MEMO = ['야근해서 힘들었지만 참았다', '산책 40분', '치팅 조금 했다…', '물 많이 마심', '컨디션 최고', '']
  for (const [p, d] of Object.entries(ppl)) {
    put('profile:' + p, 'profile', { nickname: d.nickname, color: d.color, height: d.height, startWeight: d.startWeight, targetWeight: d.targetWeight, createdAt: st, pinHash: await hash(p, '1234') })
    for (let i = 0; i <= DAYS; i++) {
      if (i > 0 && rnd() < 0.15) continue // 가끔 빼먹은 날
      const date = addDays(st, i), w = r1(d.startWeight - i * d.lose + Math.sin(i / 2.3) * 0.35 + (rnd() - 0.5) * 0.3)
      put(`entry:${p}:${date}`, 'entry', { person: p, date, weight: i === 0 ? d.startWeight : w, mood: pick(MOODS), meals: Object.fromEntries([['b', pick(B)], ['l', pick(L)], ['d', pick(D)], ['s', pick(SN)]].filter(([, v]) => v)), memo: pick(MEMO) })
      if (i % 7 === 0) put(`photo:${p}-s${i}`, 'photo', { person: p, date, kind: 'selfie', path: sampleImage('selfie', p, i / 7), at: i })
      if (i % 4 === 1) put(`photo:${p}-m${i}`, 'photo', { person: p, date, kind: 'meal', path: sampleImage('meal', p, i), at: i })
    }
  }
  put('meta:couple', 'meta', { startDate: st })
  put('dday:body', 'dday', { title: '바디프로필 촬영', start: st, end: addDays(today(), 30), scope: 'couple', owner: 'jieun', creator: 'jieun', at: 1 })
  put('dday:first', 'dday', { title: '첫 30일', start: st, end: addDays(st, 29), scope: 'solo', owner: 'ire', creator: 'ire', at: 2 })
  put('dday:trip', 'dday', { title: '여름 휴가', start: today(), end: addDays(today(), 80), scope: 'solo', owner: 'jieun', creator: 'jieun', at: 3 })
  const ago = n => Date.now() - n * 864e5
  put('reward:beef', 'reward', { title: '소고기 오마카세', emoji: '🥩', type: 'kg', value: 4, scope: 'couple', owner: 'jieun', creator: 'jieun', at: 1, unlocked: { ire: ago(12) } })
  put('reward:shoes', 'reward', { title: '러닝화 사기', emoji: '🛍️', type: 'streak', value: 5, scope: 'solo', owner: 'ire', creator: 'ire', at: 2, unlocked: { ire: ago(40) }, doneAt: ago(35) })
  put('reward:game', 'reward', { title: '게임기 사기', emoji: '🎁', type: 'goal', value: null, scope: 'solo', owner: 'ire', creator: 'ire', at: 3, unlocked: {} })
  put('reward:cake', 'reward', { title: '조각 케이크', emoji: '🍰', type: 'kg', value: 2, scope: 'solo', owner: 'jieun', creator: 'jieun', at: 4, unlocked: { jieun: ago(20) } })
  put('reward:jeju', 'reward', { title: '제주 여행', emoji: '✈️', type: 'pct', value: 8, scope: 'couple', owner: 'ire', creator: 'ire', at: 5, unlocked: {} })
  put('knock:sample', 'knock', { from: 'jieun', to: 'ire', status: 'pending', at: Date.now() })
  put('req:sample', 'req', { ddayId: 'dday:body', from: 'ire', to: 'jieun', title: '바디프로필 촬영', start: st, end: addDays(today(), 40), status: 'pending', at: Date.now() })
  localStorage.setItem('ez-demo', JSON.stringify(rows))
  await db.load()
}

// ---------- 액션 ----------
const A = {
  close: closeSheet,
  async login() {
    const r = await sb.auth.signInWithPassword({ email: $('#lgE').value.trim(), password: $('#lgP').value })
    if (r.error) return toast('이메일이나 비밀번호가 맞지 않아요')
    await boot()
  },
  pick(el) {
    const p = el.dataset.p, pr = prof(p)
    S.tab = 'home'
    if (pr?.pinHash) lock(p)
    else startOb(p, pr ? ['pin', 'pin2'] : ['pin', 'pin2', 'nick', 'color', 'body'])
    render()
  },
  toPick() { if (S.ob?.back) { const p = S.ob.p; S.ob = null; return enter(p) } S.ob = null; S.me = null; S.screen = 'pick'; render() },
  key(el) {
    if (S.lockUntil > Date.now()) return toast('잠시 후에 다시 시도해 주세요')
    const k = el.dataset.k
    if (k === '⌫') S.pin = S.pin.slice(0, -1)
    else if (S.pin.length < 4) S.pin += k
    render(false)
    if (S.pin.length === 4) setTimeout(() => run(() => S.pinCb(S.pin)), 150)
  },
  color(el) {
    const c = el.dataset.v
    if (S.ob) S.ob.d.color = c
    else S.color = c
    el.parentElement.querySelectorAll('.on').forEach(b => b.classList.remove('on'))
    el.classList.add('on')
    Object.assign($('#colorPrev').style, { background: c, color: ink(c) })
  },
  async obNext() {
    const { d, steps, i } = S.ob
    if (steps[i] === 'nick') { const n = $('#obNick').value.trim(); if (!n) return toast('닉네임을 입력해 주세요'); d.nickname = n }
    if (steps[i] === 'body') {
      const h = num('#obH', 100, 250), s = num('#obS', 20, 300), t = num('#obT', 20, 300)
      if (!h || !s || !t) return toast('키와 체중을 확인해 주세요')
      Object.assign(d, { height: h, startWeight: s, targetWeight: t })
    }
    await obNextStep()
  },
  tab(el) { if (S.tab === el.dataset.v) return scrollTo({ top: 0, behavior: 'smooth' }); S.tab = el.dataset.v; S.rulerV = null; render(); scrollTo(0, 0) },
  settings,
  async rulerSave() { await saveToday(S.rulerV ?? +$('#ruler').dataset.v) },
  typeW() { sheet(`<h2>오늘 체중</h2><div class="input-unit" data-unit="kg"><input class="input" id="qW" type="number" inputmode="decimal" step="0.1" placeholder="0.0" aria-label="오늘 체중"></div><button class="btn gap" data-a="quickW">기록하기</button>`); setTimeout(() => $('#qW')?.focus(), 350) },
  async quickW() {
    const w = num('#qW', 20, 300)
    if (!w) return toast('체중을 확인해 주세요')
    closeSheet()
    await saveToday(w)
  },
  dayOpen(el) { openDay(el.dataset.d) },
  entryForm(el) { entryForm(el.dataset.d) },
  mood(el) { S.mood = S.mood === el.dataset.v ? null : el.dataset.v; el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === S.mood)) },
  async entrySave(el) {
    const ds = el.dataset.d, raw = $('#fW').value
    const w = raw ? num('#fW', 20, 300) : null
    if (raw && !w) return toast('체중을 확인해 주세요')
    const meals = Object.fromEntries(MEALS.map(([k]) => [k, $('#fm_' + k).value.trim()]).filter(([, v]) => v))
    await db.put(`entry:${S.me}:${ds}`, 'entry', { person: S.me, date: ds, weight: w, mood: S.mood, meals, memo: $('#fMemo').value.trim() })
    toast('저장했어요')
    await checkRewards()
    render(false)
    openDay(ds)
  },
  calMove(el) { const [Y, M] = S.cal, d = new Date(Y, M + +el.dataset.v, 1); S.cal = [d.getFullYear(), d.getMonth()]; swap() },
  gMode(el) { S.gMode = el.dataset.v; swap() },
  gRange(el) { S.gRange = +el.dataset.v; swap() },
  pk(el) { S.pk = el.dataset.v; swap() },
  addPhoto(el) { S.upload = { date: el.dataset.d, kind: el.dataset.k }; $('#file').click() },
  photoOpen(el) {
    const x = items.get(el.dataset.id).data
    sheet(`<div class="viewer"><img data-p="${esc(x.path)}" alt="사진"></div><div class="between gap" style="padding:0 4px"><div><b style="font-weight:600">${fmtD(x.date)}</b><div class="muted">${x.kind === 'meal' ? '식단' : '셀카'}</div></div>
      ${x.person === S.me ? `<button class="link red" data-a="photoDel" data-id="${el.dataset.id}">삭제</button>` : ''}</div>`)
  },
  async photoDel(el) {
    if (!confirm('이 사진을 삭제할까요? 되돌릴 수 없어요.')) return
    const x = items.get(el.dataset.id).data
    await db.del(el.dataset.id)
    closeSheet(); toast('삭제했어요'); render()
    db.removeFile(x.path).catch(err => console.warn('사진 파일 삭제 실패(기록은 지워짐)', err))
  },
  rTab(el) { S.rTab = el.dataset.v; swap() },
  rewardNew: rewardForm,
  rfEmoji(el) { S.rf.emoji = el.dataset.v; el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)) },
  rfType(el) { S.rf.title = $('#rfT').value; S.rf.value = $('#rfV')?.value; S.rf.type = el.dataset.v; sheet(rewardFormHtml()) },
  rfScope(el) { S.rf.title = $('#rfT').value; S.rf.value = $('#rfV')?.value; S.rf.scope = el.dataset.v; sheet(rewardFormHtml()) },
  async rewardSave() {
    const f = S.rf, title = $('#rfT').value.trim()
    if (!title) return toast('보상 이름을 입력해 주세요')
    const value = f.type === 'goal' ? null : num('#rfV', 0.1, f.type === 'streak' ? 1000 : 100)
    if (f.type !== 'goal' && !value) return toast('기준 숫자를 확인해 주세요')
    await db.put('reward:' + uid(), 'reward', { title, emoji: f.emoji, type: f.type, value: f.type === 'streak' ? Math.round(value) : value, scope: f.scope, owner: S.me, creator: S.me, at: Date.now(), unlocked: {} })
    closeSheet(); toast('보상을 만들었어요')
    await checkRewards()
    render()
  },
  async rewardDone(el) { let now; await db.patch(el.dataset.id, d => ((now = !d.doneAt), { ...d, doneAt: now ? Date.now() : null })); toast(now ? '완료로 옮겼어요' : '받을 차례로 되돌렸어요'); swap() },
  async rewardDel(el) { if (!confirm('이 보상을 삭제할까요?')) return; await db.del(el.dataset.id); swap() },
  ddayNew() { ddayForm() },
  ddayOpen(el) { ddayOpen(el.dataset.id) },
  ddayEdit(el) { ddayForm(el.dataset.id) },
  ddScope(el) { S.ddScope = el.dataset.v; segSelect(el) },
  async ddaySave(el) {
    const title = $('#ddT').value.trim(), start = $('#ddS').value, end = $('#ddE').value, id = el.dataset.id
    if (!title || !start || !end) return toast('이름과 날짜를 입력해 주세요')
    if (end < start) return toast('목표일이 시작일보다 빨라요')
    if (!id) await db.put('dday:' + uid(), 'dday', { title, start, end, scope: S.ddScope, owner: S.me, creator: S.me, at: Date.now() })
    else {
      const d = items.get(id).data
      if (d.scope === 'couple' && d.creator !== S.me) {
        await db.put('req:' + uid(), 'req', { ddayId: id, from: S.me, to: d.creator, title, start, end, status: 'pending', at: Date.now() })
        closeSheet(); return toast(`${nick(d.creator)}님에게 허락을 요청했어요`)
      }
      await db.patch(id, x => ({ ...x, title, start, end }))
    }
    closeSheet(); toast('저장했어요'); render()
  },
  async ddayDel(el) { if (!confirm('이 D-DAY를 삭제할까요?')) return; await db.del(el.dataset.id); closeSheet(); render() },
  ddayReport(el) {
    const d = items.get(el.dataset.id).data
    openReport({ kicker: diffDays(today(), d.end) < 0 ? '최종 결산' : '중간 결산', title: d.title, from: d.start, to: d.end, persons: d.scope === 'couple' ? ['ire', 'jieun'] : [d.owner] })
  },
  async reqOk(el) {
    const r = items.get(el.dataset.id).data
    if (items.has(r.ddayId)) await db.patch(r.ddayId, x => ({ ...x, title: r.title, start: r.start, end: r.end }))
    await db.patch(el.dataset.id, x => ({ ...x, status: 'approved' }))
    toast('허락했어요'); render()
  },
  async reqNo(el) { await db.patch(el.dataset.id, x => ({ ...x, status: 'denied' })); render() },
  settleList() {
    const ps = periods().reverse()
    sheet(`<h2>다이어트 정산서</h2><p class="muted" style="margin:-4px 4px 16px">${SETTLE_DAYS}일 단위로 자동 정산돼요</p><div class="list">${ps.map(x => `<button class="li chev" data-a="settleOpen" data-n="${x.no}"><span>${x.no}차</span><b class="grow" style="text-align:right">${mdK(x.from)} ~ ${mdK(x.to)}</b></button>`).join('')}</div>`)
  },
  settleOpen(el) { const x = periods()[el.dataset.n - 1]; openReport({ kicker: `${x.no}차 정산`, title: `${x.no}차 다이어트 정산서`, from: x.from, to: x.to, persons: ['ire', 'jieun'] }) },
  repTab(el) { S.rep.tab = el.dataset.v; segSelect(el); $('#sheet .panel').scrollTo({ top: 0, behavior: 'smooth' }); paintReport() },
  repMode(el) { S.rep.mode = el.dataset.v; paintReport(true) },
  async knock() { await db.put('knock:' + uid(), 'knock', { from: S.me, to: other(S.me), status: 'pending', at: Date.now() }); toast('문을 두드렸어요'); render() },
  async knockCancel(el) { await db.del(el.dataset.id); render() },
  async knockOk(el) { await db.patch(el.dataset.id, k => ({ ...k, status: 'approved', approvedAt: Date.now() })); toast(`${KNOCK_MIN}분 동안 문을 열어줬어요`); render() },
  async knockNo(el) { await db.patch(el.dataset.id, k => ({ ...k, status: 'denied' })); render() },
  visit() { S.view = other(S.me); S.tab = 'record'; render(); scrollTo(0, 0) },
  visitEnd() { S.view = null; render() },
  async setSave() {
    const n = $('#stN').value.trim(), h = num('#stH', 100, 250), s = num('#stS', 20, 300), t = num('#stT', 20, 300)
    if (!n || !s || !t) return toast('입력값을 확인해 주세요')
    await db.patch('profile:' + S.me, d => ({ ...d, nickname: n, color: S.color, height: h, startWeight: s, targetWeight: t }))
    closeSheet(); toast('저장했어요')
    await checkRewards()
    render()
  },
  theme(el) { localStorage.setItem('ez-theme', el.dataset.v); applyTheme(); segSelect(el); if (S.me) paintColor(color(S.tab === 'home' || S.tab === 'reward' ? S.me : who())) },
  pinChange() { closeSheet(); startOb(S.me, ['pin', 'pin2'], true); render() },
  lockNow() { closeSheet(); S.me = null; S.screen = 'pick'; render() },
  async logout() { if (!confirm('이 기기에서 로그아웃할까요?')) return; await sb.auth.signOut(); localStorage.removeItem('ez-cache'); location.reload() },
  retry() { boot() },
  async sample() {
    if (!confirm('이 기기의 데모 기록을 모두 지우고 70일치 샘플 데이터로 채울까요? 비밀번호는 둘 다 1234예요.')) return
    toast('샘플 데이터를 만드는 중…', 10000)
    await seedSample()
    render(false)
    toast('샘플 데이터를 채웠어요. 비밀번호는 둘 다 1234예요', 4000)
  },
}

// 같은 화면 안에서 내용만 바꿀 때: 화면 전체를 찍는 전환 없이, 바뀐 부분만 살짝 떠오르게
function swap() {
  S.forceDraw = true
  render(false)
  if (!reduced()) $('#root main')?.animate([{ opacity: 0.35, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.32,.72,0,1)' })
}

// ---------- 탭 바 ----------
function syncTabs() {
  let bar = $('#tabbar')
  if (!bar) { bar = document.createElement('div'); bar.id = 'tabbar'; document.body.append(bar) }
  if (S.screen !== 'app') { bar.innerHTML = ''; return }
  if (!bar.firstChild) bar.innerHTML = `<div class="tabfade"></div><nav class="tabs" aria-label="탭"><i class="tab-lens"><i></i></i>${TABS.map(([k, l]) =>
    `<button class="tab" data-a="tab" data-v="${k}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[k]}</svg>${l}${k === 'home' ? '<i class="tab-dot" aria-label="새 요청" hidden></i>' : ''}</button>`).join('')}</nav>`
  const i = TABS.findIndex(([k]) => k === S.tab), lens = bar.querySelector('.tab-lens')
  bar.querySelectorAll('.tab').forEach((b, j) => { b.classList.toggle('on', j === i); j === i ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current') })
  bar.querySelector('.tab-dot').hidden = !pendingForMe()
  const to = `translateX(${i * 100}%)`
  if (lens.style.transform && lens.style.transform !== to && !reduced()) // 움직이는 동안 살짝 늘어났다 돌아오는 유리 느낌
    lens.firstChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22, .88)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 560, easing: 'cubic-bezier(.32,.72,0,1)' })
  lens.style.transform = to
}

// ---------- 렌더 ----------
// animate: 화면 전환 애니메이션 여부 / shake: 비밀번호 틀림 흔들기
let renderSeq = 0
function render(animate = true, shake = false) {
  const seq = ++renderSeq // 늦게 도착한 이전 화면이 새 화면을 덮지 않게
  S.drawNow = animate || S.forceDraw
  S.forceDraw = false
  let html, p
  if (S.screen === 'login') html = vLogin()
  else if (S.screen === 'pick') html = vPick()
  else if (S.screen === 'lock') { p = S.lockP; html = vPin(`${esc(nick(S.lockP))}님, 비밀번호를 입력하세요`, '', S.lockP, shake) }
  else if (S.screen === 'ob') { p = S.ob.p; html = vOb() }
  else if (S.screen === 'error') html = `<div class="full center"><div class="spacer"></div><h1>연결할 수 없어요</h1><p class="sub">인터넷 연결을 확인해 주세요.<br><span class="muted">${esc(S.err)}</span></p><div class="spacer"></div><button class="btn" data-a="retry">다시 시도</button></div>`
  else if (S.screen === 'app') {
    if (S.view && visitLeft() <= 0) S.view = null
    p = S.tab === 'home' || S.tab === 'reward' ? S.me : who()
    const body = { home: vHome, record: vRecord, graph: vGraph, photos: vPhotos, reward: vRewards }[S.tab]()
    html = `<div class="shell"><main>${S.offline ? '<div class="offline">오프라인이에요. 마지막으로 불러온 기록을 보여드려요.</div>' : ''}${body}</main></div>`
  }
  const paint = () => {
    if (seq !== renderSeq) return
    if (p) {
      paintColor(color(p))
    }
    $('#root').innerHTML = html
    settleSegs($('#root'))
    syncTabs()
    if (S.screen === 'app') { initRuler(); initCarousel(); run(() => hydrate($('#root'))) }
  }
  animate ? smooth(paint) : paint()
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]')
  if (!el || !A[el.dataset.a]) return
  e.preventDefault()
  if (/^(tab|key|rewardDone|mood|color|rfEmoji)$/.test(el.dataset.a) || el.closest('.seg')) haptic()
  run(() => A[el.dataset.a](el))
})
document.addEventListener('input', e => {
  if (e.target.dataset.c !== 'cmp') return
  const v = e.target.value, box = e.target.parentElement
  box.querySelector('.after').style.clipPath = `inset(0 0 0 ${v}%)`
  box.querySelector('.handle').style.left = v + '%'
})
document.addEventListener('change', e => {
  const k = e.target.dataset.c
  if (k === 'cmpA' || k === 'cmpB') { S[k] = e.target.value; render() }
})
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'qW') run(A.quickW) })

$('#file').addEventListener('change', e => run(async () => {
  const files = [...e.target.files]
  e.target.value = ''
  const { date, kind } = S.upload
  for (const [i, f] of files.entries()) {
    toast(`사진 올리는 중 ${i + 1}/${files.length}`, 60000)
    const blob = await compress(f)
    const id = uid()
    const path = await db.upload(`${S.me}/${date}/${id}.jpg`, blob)
    await db.put('photo:' + id, 'photo', { person: S.me, date, kind, path, at: Date.now(), size: blob.size })
  }
  if (files.length) toast('사진을 올렸어요')
  render(false)
  if (S.day) openDay(S.day)
}))

// 30초마다, 그리고 앱으로 돌아올 때 새 기록을 가져와요. 5분 넘게 나가 있었으면 다시 잠가요.
async function refresh() {
  if (S.screen !== 'app' || S.rulerV != null || $('#sheet').innerHTML || document.activeElement?.matches('input,textarea,select')) return
  const was = S.offline
  try { await db.load(); S.offline = false } catch { S.offline = true } // 새로고침 실패는 조용히 오프라인 표시만
  if (was !== S.offline || !S.offline) render(false)
}
addEventListener('online', () => run(refresh))
setInterval(() => document.visibilityState === 'visible' && run(refresh), 30000)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { S.hiddenAt = Date.now(); return }
  if (S.screen !== 'app') return
  if (Date.now() - S.hiddenAt > 5 * 60000) { lock(S.me); render(false) }
  run(refresh)
})

async function boot() {
  applyTheme()
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {})
  try {
    if (sb) { const { data } = await sb.auth.getSession(); if (!data.session) { S.screen = 'login'; return render(false) } }
    try { await db.load(); S.offline = false } catch (err) { if (!sb || !loadCache()) throw err; S.offline = true }
    S.screen = 'pick'
  } catch (err) { S.screen = 'error'; S.err = err.message || String(err) }
  render(false)
}

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => S.screen === 'app' && render(false))

// 주소 끝에 #selftest 를 붙이면 계산 함수를 점검해요 (콘솔 확인)
function selfTest() {
  console.assert(diffDays('2026-12-30', '2027-01-02') === 3, 'diffDays')
  console.assert(addDays('2026-02-27', 2) === '2026-03-01', 'addDays')
  console.assert(streakInfo(['2026-01-01', '2026-01-02', '2026-01-04', '2026-01-05', '2026-01-06']).best === 3, 'streak')
  console.assert(movingAvg([{ date: '2026-01-01', weight: 60 }, { date: '2026-01-02', weight: 62 }])[1].v === 61, 'movingAvg')
  console.assert(ink('hsl(211,55%,46%)') === '#FFFFFF' && ink('hsl(45,55%,46%)') === '#1D2230', 'ink')
  console.assert(ro('지은') === '으로' && ro('이레') === '로' && ro('달') === '로', 'ro')
  console.assert(PALETTE.length === 50 && /^hsl\(211,52%,(46|62)%\)$/.test(deep('hsl(211,52%,76%)')), 'palette')
  console.log('selftest done')
}
if (location.hash === '#selftest') selfTest()
boot()
