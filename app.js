gsap.registerPlugin(ScrollTrigger);

const $ = (q, r = document) => r.querySelector(q);
const $$ = (q, r = document) => [...r.querySelectorAll(q)];
const slides = $$('.slide');
const total = slides.length;
const pad = n => String(n).padStart(2, '0');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const menu = $('#menu'), refs = $('#refs');

// Độ dài "cảnh dừng" (vh) khung được ghim để diễn hoạt cảnh trước khi khung sau trượt lên đè
const HOLD = { s1: 190, s3: 130, s6: 130, s11: 130, s10: 70 };
// Điểm dừng khi bấm phím, tính theo tỉ lệ trong cảnh dừng. Khung 01 có 2 điểm: cửa đóng và tiêu đề hiện đủ.
const STOPS = { s1: [0, .74], s3: [.62], s6: [.62], s11: [.62], s10: [1] };

history.scrollRestoration = 'manual';

// Khung nội dung 1600×900 thu nhỏ vừa màn hình
function fit() {
  document.documentElement.style.setProperty('--s', Math.min($('#deck').clientWidth / 1600, innerHeight / 900));
}
fit();
addEventListener('resize', fit);

// ---------- Lenis: cuộn mượt, nối vào nhịp của GSAP ----------
const lenis = new Lenis({ lerp: reduce ? 1 : .09, wheelMultiplier: .8, smoothWheel: !reduce });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// Bọc nội dung mỗi khung vào .cam (để thu nhỏ khi bị đè) + lớp .dim + khoảng giữ cảnh
slides.forEach(s => {
  const cam = document.createElement('div');
  cam.className = 'cam';
  cam.append(...s.childNodes);
  const dim = document.createElement('div');
  dim.className = 'dim';
  s.append(cam, dim);
  s.hold = reduce ? 0 : HOLD[s.id] || 0;
  if (s.hold) {
    const h = document.createElement('div');
    h.className = 'hold';
    h.style.height = s.hold + 'vh';
    s.after(h);
  }
});

// Tách tiêu đề thành từng từ có mặt nạ (giữ nguyên ấn triện và <br>)
function split(el) {
  const walk = node => [...node.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(p => {
        if (!p) return;
        if (/^\s+$/.test(p)) return f.append(' ');
        const w = document.createElement('span'), i = document.createElement('span');
        w.className = 'w';
        i.textContent = p;
        w.append(i);
        f.append(w);
      });
      c.replaceWith(f);
    } else if (c.nodeType === 1 && c.tagName !== 'BR' && !c.classList.contains('seal')) walk(c);
  });
  walk(el);
  return $$('.w > span', el);
}

// Nối tiếp từng phần tử bằng tween riêng. from() kèm stagger trong timeline chỉ đặt trạng thái đầu cho phần tử
// đầu tiên, các phần tử sau sẽ hiện sẵn rồi mới bị kéo về (gây chớp), nên không dùng stagger ở đây.
function seq(els, vars, each) {
  const t = gsap.timeline();
  els.forEach((e, k) => t.from(e, { ...vars }, k * each));
  return t;
}

// ---------- Mây: vẽ một lần bằng canvas, sau đó chỉ di chuyển bằng transform (nhẹ cho GPU) ----------
function cloudSprite(seed, kind) {
  const w = 1000, h = 520, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  let r = seed * 7919;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const n = kind === 'full' ? 300 : 190;
  for (let i = 0; i < n; i++) {
    const px = w * (.06 + .88 * rnd());
    const py = kind === 'full' ? h * (.08 + .84 * rnd()) : h * (.3 + .7 * Math.pow(rnd(), .55));
    const rad = (kind === 'full' ? 70 : 45) + rnd() * (kind === 'full' ? 150 : 120);
    const a = .1 + rnd() * .2;
    const g = x.createRadialGradient(px, py - rad * .15, 0, px, py, rad);
    g.addColorStop(0, `rgba(255,250,238,${a})`);
    g.addColorStop(.55, `rgba(248,236,210,${a * .55})`);
    g.addColorStop(1, 'rgba(244,228,198,0)');
    x.fillStyle = g;
    x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
  }
  // Làm mềm mép ảnh mây để không lộ cạnh thẳng khi lớp mây di chuyển
  x.globalCompositeOperation = 'destination-in';
  if (kind === 'bank') {
    const m = x.createLinearGradient(0, 0, w, 0);
    m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.14, '#000'); m.addColorStop(.86, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = m; x.fillRect(0, 0, w, h);
  } else {
    x.save(); x.translate(w / 2, h * (kind === 'full' ? .5 : .62)); x.scale(w / 2, h * (kind === 'full' ? .5 : .62));
    const m = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    m.addColorStop(0, '#000'); m.addColorStop(.55, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = m; x.fillRect(-1, -1, 2, 2); x.restore();
  }
  x.globalCompositeOperation = 'source-over';
  if (kind === 'bank') {
    const g = x.createLinearGradient(0, h * .45, 0, h);
    g.addColorStop(0, 'rgba(247,238,219,0)');
    g.addColorStop(.45, 'rgba(247,238,219,.95)');
    g.addColorStop(1, '#F7EEDB');
    x.fillStyle = g;
    x.fillRect(0, h * .45, w, h * .55);
  }
  return `url(${c.toDataURL('image/png')})`;
}
if (!reduce) {
  const sprite = { dl: cloudSprite(3, 'low'), dr: cloudSprite(11, 'low'), wall: cloudSprite(5, 'bank'), drift: cloudSprite(17, 'bank'), ca: cloudSprite(23, 'full'), cb: cloudSprite(31, 'full') };
  $$('.cloud').forEach(el => {
    const k = Object.keys(sprite).find(k => el.classList.contains('cloud--' + k));
    el.style.backgroundImage = sprite[k];
  });
}

// ---------- Ghim từng khung; khung sau trượt lên đè khung trước ----------
const pins = slides.map((s, i) => {
  const last = i === total - 1;
  const len = s.hold + (last ? 0 : 100);
  return ScrollTrigger.create({ trigger: s, start: 'top top', end: '+=' + Math.max(len, 1) + '%', pin: !reduce && len > 0, pinSpacing: false });
});

// Vị trí cuộn tính bằng số từ điểm ghim của khung (v = vh so với lúc khung chạm đỉnh màn hình).
// Không dùng chính khung bị ghim làm trigger: GSAP sẽ cộng thêm thời lượng ghim vào vị trí.
const at = (s, v) => () => pins[slides.indexOf(s)].start + v * innerHeight / 100;
const vw = k => () => innerWidth * k;
const vh = k => () => innerHeight * k;

if (!reduce) {
  slides.forEach((s, i) => {
    if (i === total - 1) return;
    const tl = gsap.timeline({ scrollTrigger: { start: at(s, s.hold), end: at(s, s.hold + 100), scrub: true } })
      .to($('.cam', s), { scale: .9, yPercent: -5, ease: 'none' }, 0);
    // Khung 01 kết thúc bằng bức mây kem: không làm tối để khỏi ngả xám
    if (s.id !== 's1') tl.to($('.dim', s), { opacity: .72, ease: 'none' }, 0);
  });

  // ---------- 01: cổng mở ----------
  // Lúc tải trang: khe sáng mở dọc, biển tên và vòng cửa hiện ra
  gsap.timeline({ delay: .2 })
    .from('.door__light', { scaleY: 0, duration: 1.4, ease: 'power3.inOut' })
    .from('.door__plate', { autoAlpha: 0, y: -24, duration: 1, ease: 'power3.out' }, '-=.6')
    .add(seq($$('.door__ring'), { scale: .5, autoAlpha: 0, duration: .8, ease: 'back.out(2)' }, .12), '-=.7')
    .from('.door__cta', { autoAlpha: 0, y: 12, duration: .8 }, '-=.5');

  // Theo nhịp cuộn: tia sáng xòe → cửa mở → mây tách đôi → tiêu đề hiện trên cảnh → bức mây dâng lên.
  // Mọi đoạn nối tiếp nhau để lúc nào cuộn cũng thấy chuyển động (không có quãng "đứng").
  const d = slides[0];
  const heroWords = split($('.door__hero .door__title'));
  gsap.timeline({ scrollTrigger: { start: at(d, 0), end: at(d, d.hold), scrub: true }, defaults: { ease: 'none' } })
    .to('.door__front', { autoAlpha: 0, y: -20, duration: .08 }, 0)
    .to('.door__light', { scaleX: 6, opacity: 0, duration: .2, ease: 'power1.in' }, .02)
    .fromTo('.door__rays', { opacity: 0, rotation: -10, scale: .7 }, { opacity: 1, rotation: 0, scale: 1.05, duration: .16, ease: 'sine.out' }, .02)
    .to('.door__rays', { opacity: 0, rotation: 8, scale: 1.6, duration: .26, ease: 'sine.in' }, .18)
    .to('.door--l', { xPercent: -104, rotationY: 42, transformPerspective: 1400, transformOrigin: 'left center', duration: .5, ease: 'sine.inOut' }, .04)
    .to('.door--r', { xPercent: 104, rotationY: -42, transformPerspective: 1400, transformOrigin: 'right center', duration: .5, ease: 'sine.inOut' }, .04)
    .fromTo('.door__bg', { scale: 1.38 }, { scale: 1, duration: 1 }, 0)
    .fromTo('.cloud--dl', { xPercent: 0, yPercent: 0, scale: 1, opacity: 1 }, { xPercent: -60, yPercent: 12, scale: 1.35, opacity: 0, duration: .42, ease: 'sine.in' }, .14)
    .fromTo('.cloud--dr', { xPercent: 0, yPercent: 0, scale: 1, opacity: 1 }, { xPercent: 60, yPercent: 8, scale: 1.35, opacity: 0, duration: .42, ease: 'sine.in' }, .14)
    .from('.door__hero .door__text', { autoAlpha: 0, scale: .94, duration: .1 }, .38)
    .from('.door__hero .door__label', { autoAlpha: 0, y: 24, duration: .1 }, .4)
    .add(seq(heroWords, { yPercent: 115, duration: .16, ease: 'power2.out' }, .025), .42)
    .from('.door__hero .door__sub', { autoAlpha: 0, y: 24, duration: .1 }, .56)
    .from('.door__hero .seal', { scale: 2.6, rotation: -30, autoAlpha: 0, duration: .06, ease: 'back.out(2)' }, .62)
    .to('.door__hero .door__text', { autoAlpha: 0, y: -60, scale: 1.04, duration: .12 }, .84)
    .fromTo('.cloud--wall', { yPercent: 100, opacity: 1 }, { yPercent: 0, duration: .22, ease: 'sine.out' }, .78);

  // ---------- Khung chuyển chương: bay xuyên mây, số vàng thu nét, đóng triện, kẻ chỉ vàng, cánh sen lướt qua ----------
  $$('.s-chapter').forEach(s => {
    const words = split($('.chapter__title', s));
    gsap.timeline({ scrollTrigger: { start: at(s, 0), end: at(s, s.hold), scrub: true, invalidateOnRefresh: true }, defaults: { ease: 'none' } })
      .fromTo($('.cloud--ca', s), { xPercent: 0, yPercent: 0, scale: 1.1, opacity: 1 }, { xPercent: -75, yPercent: -12, scale: 1.6, opacity: 0, duration: .38, ease: 'sine.in' }, 0)
      .fromTo($('.cloud--cb', s), { xPercent: 0, yPercent: 0, scale: 1.1, opacity: 1 }, { xPercent: 75, yPercent: 12, scale: 1.6, opacity: 0, duration: .38, ease: 'sine.in' }, 0)
      .fromTo($('.bg', s), { scale: 1.35 }, { scale: 1.02, duration: 1 }, 0)
      .from($('.chapter__num', s), { scale: 1.9, autoAlpha: 0, filter: 'blur(14px)', duration: .36, ease: 'power2.out' }, .08)
      .add(seq(words, { yPercent: 115, duration: .2, ease: 'power3.out' }, .022), .26)
      .from($('.chapter__title .seal', s), { scale: 2.8, rotation: -30, autoAlpha: 0, duration: .08, ease: 'back.out(2)' }, .5)
      .fromTo($('.chapter__rule', s), { scaleX: 0 }, { scaleX: 1, duration: .14, ease: 'power2.out' }, .5)
      .from($('.chapter__lead', s), { autoAlpha: 0, y: 30, duration: .12 }, .54)
      .to($('.chapter__num', s), { scale: 1.08, opacity: .6, duration: .38 }, .62)
      .fromTo($('.petal--a', s), { x: vw(.75), y: vh(-.35), rotation: 110 }, { x: 0, y: 0, rotation: 38, duration: .55, ease: 'power2.out' }, .05)
      .fromTo($('.petal--b', s), { x: vw(.6), y: vh(-.5), rotation: -90 }, { x: 0, y: 0, rotation: -32, duration: .5, ease: 'power2.out' }, .1)
      .to($('.petal--a', s), { x: vw(-.25), y: vh(.15), rotation: 70, duration: .38 }, .62)
      .to($('.petal--b', s), { x: vw(.15), y: vh(.2), rotation: -60, duration: .38 }, .62);
  });

  // ---------- 02: dải mây trôi chậm trên toàn cảnh nhà sàn ----------
  gsap.set('.cloud--drift', { opacity: .9 });
  gsap.to('.cloud--drift', { xPercent: 9, duration: 16, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  // ---------- 10: dải lụa đỏ vẽ dần theo nhịp cuộn ----------
  const s10 = $('#s10');
  const ribbon = $$('.ribbon path', s10);
  ribbon.forEach(p => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); });
  gsap.timeline({ scrollTrigger: { start: at(s10, -45), end: at(s10, s10.hold), scrub: true }, defaults: { ease: 'none' } })
    .to(ribbon, { strokeDashoffset: 0, duration: 1 }, 0)
    .fromTo($('.bg', s10), { scale: 1.12 }, { scale: 1, duration: 1 }, 0);

  // ---------- Parallax ảnh trong khung ----------
  $$('.ph, .panorama__img').forEach(ph => {
    const s = ph.closest('.slide');
    gsap.fromTo(ph, { yPercent: -9 }, { yPercent: 9, ease: 'none',
      scrollTrigger: { start: at(s, -100), end: at(s, s.hold + 100), scrub: true } });
  });

  // ---------- Bụi vàng lơ lửng trong nắng ----------
  $$('.dust').forEach(box => {
    for (let i = 0; i < +box.dataset.n; i++) {
      const p = document.createElement('i'), z = 2 + Math.random() * 5;
      Object.assign(p.style, { left: Math.random() * 100 + '%', top: 25 + Math.random() * 75 + '%', width: z + 'px', height: z + 'px' });
      box.append(p);
      gsap.fromTo(p, { opacity: .3 + Math.random() * .7, x: 0, y: 0 },
        { y: -(80 + Math.random() * 200), x: (Math.random() - .5) * 120, opacity: 0, duration: 6 + Math.random() * 7, repeat: -1, delay: -Math.random() * 10, ease: 'sine.out' });
    }
  });

  // ---------- Xuất hiện nội dung từng khung ----------
  slides.filter(s => !s.matches('.s-door, .s-chapter')).forEach(reveal);

  // Sách ở khung 04 bồng bềnh nhẹ
  gsap.to('.relic__img', { y: -14, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  // Giải mã sẵn ảnh nền để lần đầu cuộn tới không bị khựng
  addEventListener('load', () => $$('[style*="--img"]').forEach(el => {
    const m = el.style.getPropertyValue('--img').match(/url\((.*?)\)/);
    if (m) { const im = new Image(); im.src = m[1]; im.decode().catch(() => {}); }
  }));
}

function reveal(s) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out', duration: 1 } });
  $$('.title, .end__big', s).forEach(t => tl.add(seq(split(t), { yPercent: 115, duration: 1.1, ease: 'power4.out' }, .05), 0));
  tl.from($$('.kicker', s), { autoAlpha: 0, x: -24 }, 0);

  $$('.rv', s).filter(e => !e.matches('.title, .kicker, .end__big')).forEach((e, k) => {
    const t = .15 + k * .09;
    if (e.matches('.drop')) tl.from(e, { y: -130, autoAlpha: 0, rotation: k % 2 ? 4 : -4, transformOrigin: 'top center', duration: 1.6, ease: 'elastic.out(1, .55)' }, t);
    else if (e.matches('.unroll')) tl.fromTo(e, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(-30% -30% -30% -30%)', duration: 1.3, ease: 'power2.inOut' }, t);
    else if (e.matches('.zoom')) tl.from(e, { scale: 1.2, autoAlpha: 0, filter: 'blur(12px)', duration: 1.4 }, t);
    else if (e.matches('.bar')) tl.from(e, { scaleX: 0, autoAlpha: 0, duration: 1, ease: 'power3.inOut' }, t);
    else tl.from(e, { y: 50, autoAlpha: 0 }, t);
  });

  // Đóng triện: ấn đỏ dập xuống sau khi thẻ đã vào chỗ
  const seals = $$('.seal', s).filter(x => !x.closest('.title, .end__sub'));
  if (seals.length) tl.add(seq(seals, { scale: 2.3, autoAlpha: 0, rotation: -22, duration: .5, ease: 'back.out(2.4)' }, .08), '-=.7');

  const str = $('.string path', s);
  if (str) { const L = str.getTotalLength(); tl.fromTo(str, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, .1); }

  const year = $('.year b', s);
  if (year) { const o = { v: 1969 }; tl.to(o, { v: 2024, duration: 1.6, ease: 'power2.out', onUpdate: () => (year.textContent = Math.round(o.v)) }, .2); }

  if (s.id === 's15') {
    tl.fromTo($('.cloud--ca', s), { opacity: 1, xPercent: 0, scale: 1.1 }, { opacity: 0, xPercent: -70, scale: 1.5, duration: 2.4, ease: 'power2.inOut' }, 0)
      .fromTo($('.cloud--cb', s), { opacity: 1, xPercent: 0, scale: 1.1 }, { opacity: 0, xPercent: 70, scale: 1.5, duration: 2.4, ease: 'power2.inOut' }, 0)
      .from('.pillar--l', { xPercent: -140, duration: 1.8, ease: 'power3.inOut' }, .2)
      .from('.pillar--r', { xPercent: 140, duration: 1.8, ease: 'power3.inOut' }, .2)
      .from('.end__sub .seal', { scale: 2.6, rotation: -30, autoAlpha: 0, duration: .5, ease: 'back.out(2)' }, 1.1)
      .fromTo($('.bg', s), { scale: 1.25 }, { scale: 1, duration: 3, ease: 'power2.out' }, 0)
      .fromTo($('.petal--a', s), { x: vw(.5), rotation: 90 }, { x: 0, rotation: 38, duration: 2.2, ease: 'power3.out' }, .3)
      .fromTo($('.petal--b', s), { x: vw(.5), rotation: 90 }, { x: 0, rotation: -32, duration: 2.2, ease: 'power3.out' }, .5);
  }

  ScrollTrigger.create({ start: at(s, -55), end: at(s, s.hold + 100), onEnter: () => tl.play(), onLeaveBack: () => tl.reverse() });
}

// ---------- Điều hướng: danh sách điểm dừng (khung, vị trí cuộn) ----------
const points = () => pins.flatMap((p, i) => (STOPS[slides[i].id] || [0]).map(f => ({ i, y: p.start + f * slides[i].hold * innerHeight / 100 })));
const pointAt = (y, slack) => { let k = 0; points().forEach((p, j) => { if (p.y <= y + slack) k = j; }); return k; };

function scrollToY(y) {
  const dist = Math.abs(y - lenis.scroll) / innerHeight;
  lenis.scrollTo(y, { duration: Math.min(3.4, 1 + dist * .55), easing: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
}
const go = i => scrollToY(points().find(p => p.i === Math.max(0, Math.min(total - 1, i))).y);
const step = dir => { const pts = points(), k = Math.max(0, Math.min(pts.length - 1, pointAt(lenis.targetScroll, 4) + dir)); scrollToY(pts[k].y); };
const next = () => step(1);
const prev = () => step(-1);

// Menu
const list = $('#menuList');
slides.forEach((s, i) => {
  const li = document.createElement('li');
  li.innerHTML = '<button></button>';
  li.firstChild.textContent = s.getAttribute('aria-label');
  li.firstChild.onclick = () => { menu.close(); go(i); };
  list.append(li);
});
$('#menuBtn').onclick = () => menu.showModal();
$('#refsBtn').onclick = () => refs.showModal();
$$('dialog').forEach(d => {
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => lenis.start());
  new MutationObserver(() => d.open && lenis.stop()).observe(d, { attributes: true, attributeFilter: ['open'] });
});
$$('[data-close]').forEach(b => (b.onclick = () => b.closest('dialog').close()));
$$('[data-go]').forEach(b => (b.onclick = () => go(+b.dataset.go - 1)));
$('#openDoor').onclick = next;
$('#nextBtn').onclick = next;
$('#prevBtn').onclick = prev;

addEventListener('keydown', e => {
  if (menu.open || refs.open) return;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
  else if (e.key === 'Home') { e.preventDefault(); go(0); }
  else if (e.key === 'End') { e.preventDefault(); go(total - 1); }
});

// Viền phải: tên chương, số khung, thanh tiến trình
let shown = -1;
function updateRail() {
  gsap.set('#progress', { scaleY: lenis.progress || 0 });
  const st = pins.map(p => p.start);
  let i = 0;
  st.forEach((v, k) => { if (v <= lenis.scroll + innerHeight * .5) i = k; });
  if (i === shown) return;
  shown = i;
  const name = $('#chapterName');
  gsap.fromTo(name, { autoAlpha: 0, y: 10 }, { autoAlpha: .8, y: 0, duration: .5 });
  name.textContent = slides[i].dataset.chapter;
  $('#counter').innerHTML = pad(i + 1) + '<br>' + pad(total);
  history.replaceState(null, '', '#s-' + (i + 1));
  $$('#menuList button').forEach((b, k) => b.toggleAttribute('aria-current', k === i));
}
lenis.on('scroll', updateRail);

// Parallax theo con trỏ (lớp nền, cánh sen, cột trụ)
if (!reduce) {
  const layers = $$('[data-depth]').map(el => ({ el, k: +el.dataset.depth }));
  addEventListener('mousemove', e => {
    const mx = e.clientX / innerWidth - .5, my = e.clientY / innerHeight - .5;
    layers.forEach(l => (l.el.style.translate = `${(-mx * l.k).toFixed(1)}px ${(-my * l.k).toFixed(1)}px`));
  });
}

// Mở thẳng một khung qua #s-N
const startAt = +(location.hash.match(/^#s-(\d+)$/) || [])[1];
addEventListener('load', () => {
  ScrollTrigger.refresh();
  if (startAt > 1 && startAt <= total) lenis.scrollTo(points().find(p => p.i === startAt - 1).y, { immediate: true, force: true });
  updateRail();
});
