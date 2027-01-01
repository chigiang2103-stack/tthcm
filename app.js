gsap.registerPlugin(ScrollTrigger);

const $ = (q, r = document) => r.querySelector(q);
const $$ = (q, r = document) => [...r.querySelectorAll(q)];
const goc = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const bia = $('#bia');
const slides = $$('.slide');
const last = slides.length - 1;
// Trang 1 là bìa, từ trang 2 là các .slide
const ten = ['bia', ...slides.map(s => s.id)];
const nhan = ['Bìa', ...slides.map(s => s.getAttribute('aria-label'))];
const pad = n => String(n).padStart(2, '0');

// Cảnh dừng (vh): khung được ghim để diễn hoạt cảnh trước khi khung sau trượt lên đè.
// STOPS: điểm dừng khi bấm phím, tính theo tỉ lệ trong cảnh dừng. Ở mục lục, cảnh dừng là lúc bìa tách đôi.
const HOLD = { mucluc: 110, mo1: 130, mo2: 130, mo3: 130, mo4: 130, quocte: 70 };
const STOPS = { mucluc: 1, mo1: .62, mo2: .62, mo3: .62, mo4: .62, quocte: 1 };

history.scrollRestoration = 'manual';

// Khung nội dung 1600×900 thu nhỏ vừa màn hình
function fit() {
  goc.style.setProperty('--s', Math.min($('#deck').clientWidth / 1600, innerHeight / 900));
  goc.style.setProperty('--sb', Math.min(innerWidth / 1600, innerHeight / 900));
}
fit();
addEventListener('resize', fit);

// Nửa phải của bìa là bản sao của nửa trái
const nua = $('.nua');
nua.after(Object.assign(nua.cloneNode(true), { ariaHidden: 'true' }));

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
  s.nen = []; // chuyển động nền lặp mãi, chỉ chạy khi khung ở gần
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

// ---------- Cây có gốc: cành và rễ sinh bằng đệ quy, mỗi đời một nét để vẽ dần từ gốc ra ngọn ----------
function trongCay(svg) {
  let r = 20;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const doi = { than: [], re: [] }, ngon = [];
  const moc = (loai, x, y, goc, dai, day, n) => {
    const x2 = x + Math.cos(goc) * dai, y2 = y + Math.sin(goc) * dai, cong = (rnd() - .5) * dai * .35;
    (doi[loai][n] ??= { d: '', day }).d += `M${x.toFixed(1)} ${y.toFixed(1)}Q${((x + x2) / 2 + cong).toFixed(1)} ${((y + y2) / 2 + cong * .4).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    if (n >= 7) return ngon.push([x2, y2]);
    const len = loai === 're' ? -1 : 1, nhanh = n < 1 ? 3 : 2;
    for (let i = 0; i < nhanh; i++) {
      let g = goc + (i / (nhanh - 1) - .5) * (n < 1 ? 1.5 : .95) + (rnd() - .5) * .35;
      g += Math.cos(g) * -.05 * len; // cành ngóc lên, rễ cắm xuống
      moc(loai, x2, y2, g, dai * (n < 1 ? .66 : .8) * (.85 + rnd() * .3), day * .66, n + 1);
    }
  };
  moc('than', 370, 620, -Math.PI / 2, 165, 46, 0);
  const caTan = ngon.splice(0);
  for (const g of [.28, .8, 1.35, 1.85, 2.35, 2.86]) moc('re', 370, 612, g, 100, 20, 3);
  const net = (d, lop, day) => `<path class="${lop}" d="${d}" stroke-width="${Math.max(1.4, day).toFixed(1)}"/>`;
  svg.innerHTML = net('M-60 620H700', 'dat', 2) + doi.re.filter(Boolean).map(o => net(o.d, 're', o.day)).join('') + doi.than.map(o => net(o.d, 'than', o.day)).join('')
    + (svg.dataset.cay === 'la' ? ['#8C2318', '#C99738', '#5E6B34'].map((mau, k) => `<path class="la" style="--mau:${mau}" d="${caTan.filter((_, i) => i % 3 === k).map(([x, y]) => `M${(x - 14).toFixed(1)} ${y.toFixed(1)}q14 -19 28 0q-14 19 -28 0z`).join('')}"/>`).join('') : '');
}
$$('[data-cay]').forEach(trongCay);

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
    x.globalCompositeOperation = 'source-over';
    const g = x.createLinearGradient(0, h * .45, 0, h);
    g.addColorStop(0, 'rgba(247,238,219,0)');
    g.addColorStop(.45, 'rgba(247,238,219,.95)');
    g.addColorStop(1, '#F7EEDB');
    x.fillStyle = g;
    x.fillRect(0, h * .45, w, h * .55);
  } else {
    x.save(); x.translate(w / 2, h / 2); x.scale(w / 2, h / 2);
    const m = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    m.addColorStop(0, '#000'); m.addColorStop(.55, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = m; x.fillRect(-1, -1, 2, 2); x.restore();
  }
  return `url(${c.toDataURL('image/png')})`;
}
if (!reduce) {
  const sprite = { drift: cloudSprite(17, 'bank'), ca: cloudSprite(23, 'full'), cb: cloudSprite(31, 'full') };
  Object.entries(sprite).forEach(([k, v]) => $$('.cloud--' + k).forEach(el => (el.style.backgroundImage = v)));
}

// ---------- Ghim từng khung; khung sau trượt lên đè khung trước ----------
const pins = slides.map((s, i) => {
  const len = s.hold + (i === last ? 0 : 100);
  return ScrollTrigger.create({ trigger: s, start: 'top top', end: '+=' + Math.max(len, 1) + '%', pin: !reduce && len > 0, pinSpacing: false });
});

// Vị trí cuộn tính bằng số từ điểm ghim của khung (v = vh so với lúc khung chạm đỉnh màn hình).
// Không dùng chính khung bị ghim làm trigger: GSAP sẽ cộng thêm thời lượng ghim vào vị trí.
const at = (s, v) => () => pins[slides.indexOf(s)].start + v * innerHeight / 100;
const vw = k => () => innerWidth * k;
const vh = k => () => innerHeight * k;

if (!reduce) {
  slides.forEach((s, i) => {
    if (i === last) return;
    gsap.timeline({ scrollTrigger: { start: at(s, s.hold), end: at(s, s.hold + 100), scrub: true } })
      .to($('.cam', s), { scale: .9, yPercent: -5, ease: 'none' }, 0)
      .to($('.dim', s), { opacity: .72, ease: 'none' }, 0);
  });

  // ---------- Bìa: hai nửa mặt trống tách sang hai bên, lộ ra mục lục ----------
  const [trai, phai] = $$('.nua');
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { start: 0, end: at(slides[0], slides[0].hold), scrub: true,
    onUpdate: t => { bia.classList.toggle('mo', t.progress > .999); bia.classList.toggle('dung', t.progress < .01); } } })
    .to(trai, { xPercent: -50.5 }, 0)
    .to(phai, { xPercent: 50.5 }, 0)
    .to('.bia__tiep', { autoAlpha: 0, duration: .05 }, 0);
  // Màn mở, chạy một lần: trống hiện, vành lan ra, tên đề tài trồi lên. Chọn cả hai nửa nên chúng khớp nhau.
  const mo1 = gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from('.mat', { scale: .6, autoAlpha: 0, duration: 1.5 }, 0)
    .from('.vanh, .dan', { scale: .8, autoAlpha: 0, transformOrigin: '50% 37%', duration: 1.8 }, .35)
    .from('.mon', { autoAlpha: 0, y: 20, duration: .8 }, .7);
  $$('.bia h1').forEach(h => mo1.add(seq(split(h), { yPercent: 115, duration: .9, ease: 'power3.out' }, .06), .8));

  // ---------- Khung chuyển chương: bay xuyên mây, số vàng thu nét, đóng triện, kẻ chỉ vàng, cánh sen lướt qua ----------
  $$('.s-chapter').forEach(s => {
    const words = split($('.chapter__title', s));
    gsap.timeline({ scrollTrigger: { start: at(s, 0), end: at(s, s.hold), scrub: true, invalidateOnRefresh: true }, defaults: { ease: 'none' } })
      .fromTo($('.cloud--ca', s), { xPercent: 0, yPercent: 0, scale: 1.1, opacity: 1 }, { xPercent: -75, yPercent: -12, scale: 1.6, opacity: 0, duration: .38, ease: 'sine.in' }, 0)
      .fromTo($('.cloud--cb', s), { xPercent: 0, yPercent: 0, scale: 1.1, opacity: 1 }, { xPercent: 75, yPercent: 12, scale: 1.6, opacity: 0, duration: .38, ease: 'sine.in' }, 0)
      .fromTo($('.bg', s), { scale: 1.35 }, { scale: 1.02, duration: 1 }, 0)
      .from($('.chapter__num', s), { scale: 1.9, autoAlpha: 0, filter: 'blur(14px)', duration: .36, ease: 'power2.out' }, .08)
      .add(seq(words, { yPercent: 115, duration: .2, ease: 'power3.out' }, Math.min(.022, .13 / words.length)), .26) // xong trước điểm dừng .62
      .from($('.chapter__title .seal', s), { scale: 2.8, rotation: -30, autoAlpha: 0, duration: .08, ease: 'back.out(2)' }, .5)
      .fromTo($('.chapter__rule', s), { scaleX: 0 }, { scaleX: 1, duration: .14, ease: 'power2.out' }, .5)
      .from($('.chapter__lead', s), { autoAlpha: 0, y: 30, duration: .12 }, .5)
      .to($('.chapter__num', s), { scale: 1.06, transformOrigin: 'left bottom', duration: .38 }, .62)
      .fromTo($('.petal--a', s), { x: vw(.75), y: vh(-.35), rotation: 110 }, { x: vw(-.4), y: vh(.3), rotation: 38, duration: .54, ease: 'none' }, .05)
      .fromTo($('.petal--b', s), { x: vw(.6), y: vh(-.5), rotation: -90 }, { x: vw(.1), y: vh(.75), rotation: -32, duration: .5, ease: 'none' }, .1);
  });

  // ---------- Mục lục: dải mây trôi chậm trên toàn cảnh nhà sàn ----------
  gsap.set('.cloud--drift', { opacity: .9 });
  slides[0].nen.push(gsap.to('.cloud--drift', { xPercent: 9, duration: 16, ease: 'sine.inOut', yoyo: true, repeat: -1 }));

  // ---------- Quốc tế: dải lụa đỏ vẽ dần theo nhịp cuộn ----------
  const map = $('#quocte'), ribbon = $$('.ribbon path', map);
  ribbon.forEach(p => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); });
  gsap.timeline({ scrollTrigger: { start: at(map, -45), end: at(map, map.hold), scrub: true }, defaults: { ease: 'none' } })
    .to(ribbon, { strokeDashoffset: 0, duration: 1 }, 0)
    .fromTo($('.bg', map), { scale: 1.12 }, { scale: 1, duration: 1 }, 0);

  // ---------- Parallax ảnh trong khung; ảnh chân dung (.tinh) đứng yên để không cắt mất đầu ----------
  $$('.ph:not(.tinh), .panorama__img').forEach(ph => {
    const s = ph.closest('.slide');
    gsap.fromTo(ph, { yPercent: -9 }, { yPercent: 9, ease: 'none',
      scrollTrigger: { start: at(s, -100), end: at(s, s.hold + 100), scrub: true } });
  });

  // ---------- Bụi vàng lơ lửng ----------
  $$('.dust').forEach(box => {
    const s = box.closest('.slide');
    for (let i = 0; i < +box.dataset.n; i++) {
      const p = document.createElement('i'), z = 2 + Math.random() * 5;
      Object.assign(p.style, { left: Math.random() * 100 + '%', top: 25 + Math.random() * 75 + '%', width: z + 'px', height: z + 'px' });
      box.append(p);
      s.nen.push(gsap.fromTo(p, { opacity: .3 + Math.random() * .7, x: 0, y: 0 },
        { y: -(80 + Math.random() * 200), x: (Math.random() - .5) * 120, opacity: 0, duration: 6 + Math.random() * 7, repeat: -1, delay: -Math.random() * 10, ease: 'sine.out' }));
    }
  });

  // Sách Đường Kách mệnh bồng bềnh nhẹ
  const sach = $('.relic__img');
  sach.closest('.slide').nen.push(gsap.to(sach, { y: -12, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));

  // ---------- Xuất hiện nội dung từng khung ----------
  slides.filter(s => !s.matches('.s-chapter')).forEach(reveal);
}

function reveal(s) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out', duration: 1 } });
  $$('.title, .end__big', s).forEach(t => tl.add(seq(split(t), { yPercent: 115, duration: 1.1, ease: 'power4.out' }, .05), 0));

  $$('.rv', s).forEach((e, k) => {
    const t = .15 + k * .09;
    if (e.matches('.drop')) tl.from(e, { y: -130, autoAlpha: 0, rotation: k % 2 ? 4 : -4, transformOrigin: 'top center', duration: 1.6, ease: 'elastic.out(1, .55)' }, t);
    else if (e.matches('.unroll')) tl.fromTo(e, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(-30% -30% -30% -30%)', duration: 1.3, ease: 'power2.inOut' }, t);
    else if (e.matches('.zoom')) tl.from(e, { scale: 1.2, autoAlpha: 0, filter: 'blur(12px)', duration: 1.4 }, t);
    else if (e.matches('.bar')) tl.from(e, { scaleX: 0, autoAlpha: 0, duration: 1, ease: 'power3.inOut' }, t);
    else tl.from(e, { y: 50, autoAlpha: 0 }, t);
  });

  // Ảnh "tráng" dần: từ sáng chói, nhòe về rõ nét
  $$('.anh .ph', s).forEach((p, k) =>
    tl.fromTo(p, { '--dev': 1 }, { '--dev': 0, duration: 1.8, ease: 'power2.out' }, .2 + k * .16));

  // Đóng triện: ấn đỏ dập xuống sau khi thẻ đã vào chỗ
  const seals = $$('.seal', s).filter(x => !x.matches('.seal--dau'));
  if (seals.length) tl.add(seq(seals, { scale: 2.3, autoAlpha: 0, rotation: -22, duration: .5, ease: 'back.out(2.4)' }, .08), '-=.7');

  const str = $('.string path', s);
  if (str) { const L = str.getTotalLength(); tl.fromTo(str, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, .1); }

  // Đường hành trình vẽ dần, đốm sáng chạy theo; đi qua mốc nào thì mốc đó sáng lên
  const road = $('.journey__path', s);
  if (road) {
    const L = road.getTotalLength(), dot = $('.journey__dot', s), steps = $$('.jstep', s), o = { p: 0 };
    const xs = steps.map(el => parseFloat(el.style.left));
    tl.fromTo(road, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 2.6, ease: 'power1.inOut' }, .3)
      .from(dot, { autoAlpha: 0, duration: .3 }, .3)
      .to(o, { p: 1, duration: 2.6, ease: 'power1.inOut', onUpdate() {
        const pt = road.getPointAtLength(o.p * L);
        dot.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
        steps.forEach((el, k) => el.classList.toggle('on', pt.x >= xs[k] - 4));
      } }, .3);
  }

  const year = $('.year b', s);
  if (year) { const o = { v: 1969 }; tl.to(o, { v: 2024, duration: 1.6, ease: 'power2.out', onUpdate: () => (year.textContent = Math.round(o.v)) }, .2); }

  // Cây: rễ cắm xuống trước, thân cành vươn lên sau, cuối cùng ra lá
  const cay = $('[data-cay]', s);
  if (cay) {
    const ve = (q, luc) => $$(q, cay).forEach((p, k) => {
      const L = 190;
      tl.fromTo(p, { strokeDasharray: L, strokeDashoffset: L, autoAlpha: 0 }, { strokeDashoffset: 0, autoAlpha: 1, duration: .55, ease: 'power1.inOut' }, luc + k * .26);
    });
    ve('.re', .1); ve('.than', .9);
    $$('.la', cay).forEach((p, k) => tl.from(p, { autoAlpha: 0, scale: .96, transformOrigin: '50% 100%', duration: 1.1 }, 2.7 + k * .25));
  }

  // "Người đầu ngược xuống đất" lật lại thành người đứng vững
  if (s.id === 'lat') tl.fromTo('.nua2--moi .nguoi g', { rotation: 180 }, { rotation: 0, duration: 1.7, ease: 'back.out(1.3)' }, .9);

  // Phần tốt nảy nở, phần xấu lùi dần
  if (s.id === 'xaychong') tl.from('.xc__toi', { scaleX: 1.9, duration: 2.4, ease: 'power3.inOut' }, .2);

  if (s.id === 'nguyennhan') tl.from('.truc', { scaleY: 0, duration: 1.5, ease: 'power2.inOut' }, .2);

  // Dấu án dập xuống làm rung cả tờ
  if (s.id === 'tranduchau')
    tl.from('.seal--dau', { scale: 3.4, autoAlpha: 0, rotation: 14, duration: .42, ease: 'power4.in' }, 1.5)
      .fromTo('.vuan__an', { x: 0 }, { keyframes: { x: [0, -9, 7, -4, 0] }, duration: .4, ease: 'none' }, 1.92);

  if (s.id === 'camon') {
    tl.fromTo($('.cloud--ca', s), { opacity: 1, xPercent: 0, scale: 1.1 }, { opacity: 0, xPercent: -70, scale: 1.5, duration: 2.4, ease: 'power2.inOut' }, 0)
      .fromTo($('.cloud--cb', s), { opacity: 1, xPercent: 0, scale: 1.1 }, { opacity: 0, xPercent: 70, scale: 1.5, duration: 2.4, ease: 'power2.inOut' }, 0)
      .from('.pillar--l', { xPercent: -140, duration: 1.8, ease: 'power3.inOut' }, .2)
      .from('.pillar--r', { xPercent: 140, duration: 1.8, ease: 'power3.inOut' }, .2)
      .fromTo($('.bg', s), { scale: 1.25 }, { scale: 1, duration: 3, ease: 'power2.out' }, 0);
  }

  // Mục lục nằm dưới bìa nên đợi bìa hé ra mới diễn
  ScrollTrigger.create({ start: at(s, s.id === 'mucluc' ? s.hold * .3 : -55), end: at(s, s.hold + 100), onEnter: () => tl.play(), onLeaveBack: () => tl.reverse() });
}

// ---------- Điều hướng: mỗi trang một điểm dừng ----------
const diem = () => [0, ...slides.map((s, i) => pins[i].start + (STOPS[s.id] || 0) * s.hold * innerHeight / 100)];
const trangTai = y => diem().findLastIndex(v => v <= y + 4);
// dich: trang đang cuộn tới, để bấm nhanh nhiều lần vẫn được tính đủ
let dich = null;
function cuonToi(y) {
  const dist = Math.abs(y - lenis.scroll) / innerHeight;
  lenis.scrollTo(y, { immediate: reduce, onComplete: () => (dich = null), duration: Math.min(3.4, 1 + dist * .55), easing: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
}
const den = n => { dich = Math.max(0, Math.min(ten.length - 1, n)); cuonToi(diem()[dich]); };
// Ở trang phim, lần bấm tiếp đầu tiên phát phim; ở trang poster, mỗi lần bấm phóng to một phần rồi quay về toàn poster
const buoc = d => {
  const n = dich ?? trangTai(lenis.targetScroll);
  if (ten[n] === 'video' && d > 0 && !video.currentTime) return phat();
  if (ten[n] === 'poster' && phan + d >= 0) return soi((phan + d) % (VUNG.length + 1));
  den(n + d);
};
['wheel', 'touchstart'].forEach(e => addEventListener(e, () => (dich = null), { passive: true }));

// Viền phải: tên phần, số trang, thanh tiến trình
let nay = -1;
function capNhat() {
  gsap.set('#progress', { scaleY: lenis.progress || 0 });
  const y = lenis.scroll + innerHeight * .5;
  const n = y < diem()[1] ? 0 : 1 + pins.findLastIndex(p => p.start <= y);
  if (n === nay) return;
  nay = n;
  const i = Math.max(0, n - 1), name = $('#chapterName');
  slides.forEach((s, k) => {
    const gan = Math.abs(k - i) <= 1;
    s.classList.toggle('xa', !gan);
    s.nen.forEach(t => (gan ? t.play() : t.pause()));
  });
  if (ten[n] !== 'video') video.pause();
  if (ten[n] !== 'poster' && phan) soi(0);
  taiAnh(i + 2);
  gsap.fromTo(name, { autoAlpha: 0, y: 10 }, { autoAlpha: .8, y: 0, duration: .5 });
  name.textContent = slides[i].dataset.chapter;
  $('#counter').innerHTML = `<b>${n + 1}</b>/${ten.length}`;
  history.replaceState(null, '', '#trang-' + ten[n]);
  $$('#menuList button').forEach((b, k) => b.toggleAttribute('aria-current', k === n));
  veGhi();
}
// Giải mã trước ảnh của khung sắp tới để cuộn tới không bị khựng
function taiAnh(i) {
  if (slides[i]) $$('[style*="--img"]', slides[i]).forEach(el => { const im = new Image(); im.src = el.style.getPropertyValue('--img').match(/url\((.*?)\)/)[1].replace(/["']/g, ''); im.decode().catch(() => {}); });
}
lenis.on('scroll', capNhat);

// Số trang của từng phần trong mục lục
$$('.toc button').forEach(b => ($('small', b).textContent = 'Trang ' + (ten.indexOf(b.dataset.den) + 1)));

// ---------- Hộp thoại ----------
$('#menuList').innerHTML = nhan.map((t, n) => {
  const p = n ? slides[n - 1].dataset.phan : 'Mở đầu';
  return (p ? `<h3>${p}</h3>` : '') + `<button data-den="${ten[n]}"><b>${pad(n + 1)}</b>${t}</button>`;
}).join('');
const mo = id => { $('dialog[open]')?.close(); $('#' + id).showModal(); lenis.stop(); };
// Trả tiêu điểm khỏi nút vừa bấm, nếu không phím Space kế tiếp sẽ mở lại hộp thoại
$$('dialog').forEach(d => d.addEventListener('close', () => { lenis.start(); document.activeElement?.blur(); }));

// ---------- Ghi chú người nói: cửa sổ riêng, để ở màn hình laptop ----------
let ghi;
function moGhi() {
  ghi = open('', 'ghichu', 'width=760,height=820');
  if (!ghi) return;
  ghi.document.title = 'Ghi chú người nói';
  ghi.document.body.innerHTML = '<style>body{font:20px/1.6 Georgia,serif;margin:0;padding:28px 34px;background:#fff;color:#1d1a18}h1{font-size:28px;margin:0 0 14px;color:#8c2318}p{margin:0 0 14px}.cd{color:#8a6212;font:600 16px/1.5 system-ui,sans-serif}footer{border-top:1px solid #cfcac5;padding-top:12px;font-size:17px}</style><h1></h1><main></main><footer></footer>';
  ghi.onkeydown = phim; veGhi();
}
function veGhi() {
  if (!ghi || ghi.closed) return;
  ghi.document.querySelector('h1').textContent = `${nay + 1}. ${nhan[nay]}`;
  ghi.document.querySelector('main').innerHTML = (GHI[ten[nay]] || '').trim().split(/\n+/).map(p => `<p${p[0] === '[' ? ' class="cd"' : ''}>${p}</p>`).join('');
  ghi.document.querySelector('footer').textContent = nhan[nay + 1] ? 'Tiếp theo: ' + nhan[nay + 1] : 'Hết bài';
  ghi.scrollTo(0, 0);
}

// ---------- Phim ----------
const video = $('#video video');
const phat = () => video.play().catch(() => {});
['play', 'pause', 'ended'].forEach(e => video.addEventListener(e, () => video.closest('.slide').classList.toggle('dang-phat', !video.paused)));

// ---------- Poster: phóng to từng phần (x, y, rộng, cao tính theo điểm ảnh của poster) ----------
const VUNG = [[60, 490, 790, 560], [830, 490, 700, 560], [60, 1070, 1470, 560], [60, 1650, 1080, 560]];
let phan = 0;
function soi(n) {
  phan = n;
  const hinh = $('.poster'), anh = $('img', hinh), { clientWidth: W, clientHeight: H } = hinh.parentElement;
  $('#poster').classList.toggle('dang-soi', n > 0);
  if (!n) return (anh.style.transform = '');
  const [x, y, w, h] = VUNG[n - 1], k = Math.min(W / w, H / h) * .96;
  anh.style.transform = `translate(${W / 2 - (x + w / 2) * k - hinh.offsetLeft}px, ${H / 2 - (y + h / 2) * k - hinh.offsetTop}px) scale(${k * 1587 / hinh.offsetWidth})`;
}
addEventListener('resize', () => soi(phan));

// ---------- Bấm và phím ----------
document.addEventListener('click', e => {
  const b = e.target.closest('button, a, dialog, .bia');
  if (!b) return;
  if (b === bia) return buoc(1);
  if (b.matches('dialog') || 'close' in b.dataset) { if (e.target === b) b.closest('dialog').close(); return; }
  // Mở khóa cuộn ngay: sự kiện close của hộp thoại tới trễ hơn lệnh nhảy trang
  if (b.dataset.den) { $('dialog[open]')?.close(); lenis.start(); den(ten.indexOf(b.dataset.den)); }
  if (b.dataset.mo) mo(b.dataset.mo);
  if (b.dataset.buoc) buoc(+b.dataset.buoc);
  if ('phat' in b.dataset) { b.blur(); phat(); }
  if (b.dataset.soi) { b.blur(); soi(+b.dataset.soi); }
});
const toanMan = () => (document.fullscreenElement ? document.exitFullscreen() : goc.requestFullscreen());
function phim(e) {
  if (e.metaKey || e.ctrlKey || e.altKey || $('dialog[open]')) return;
  if (e.target.closest?.('button, a') && (e.key === 'Enter' || e.key === ' ')) return;
  const toi = () => buoc(1), lui = () => buoc(-1), dung = () => (ten[nay] !== 'video' || video.ended ? toi() : video.paused ? phat() : video.pause());
  const f = { ArrowRight: toi, ArrowDown: toi, PageDown: toi, ' ': dung, Enter: toi, ArrowLeft: lui, ArrowUp: lui, PageUp: lui,
    Home: () => den(0), End: () => den(ten.length - 1), m: () => mo('menu'), n: moGhi, f: toanMan }[e.key.length > 1 ? e.key : e.key.toLowerCase()];
  if (f) { e.preventDefault(); f(); }
}
addEventListener('keydown', phim);

// Parallax theo con trỏ (lớp nền, cánh sen, cột trụ)
if (!reduce) {
  const layers = $$('[data-depth]').map(el => ({ el, k: +el.dataset.depth, s: el.closest('.slide') }));
  addEventListener('mousemove', e => {
    const mx = e.clientX / innerWidth - .5, my = e.clientY / innerHeight - .5;
    layers.forEach(l => { if (!l.s.classList.contains('xa')) l.el.style.translate = `${(-mx * l.k).toFixed(1)}px ${(-my * l.k).toFixed(1)}px`; });
    // Đốm nắng trên khung tối đi theo con trỏ
    goc.style.setProperty('--mx', e.clientX + 'px');
    goc.style.setProperty('--my', e.clientY + 'px');
  });

  // Khung ảnh và thẻ nghiêng 3D theo con trỏ, có vệt sáng lướt
  if (matchMedia('(hover: hover)').matches) {
    $$('.scroll, .lathu, .nehru, .banner__cloth').forEach(el => {
      const g = document.createElement('span');
      g.className = 'glare';
      el.append(g);
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      gsap.set(el, { transformPerspective: 900 });
      const rx = gsap.quickTo(el, 'rotationX', { duration: .7, ease: 'power3' }), ry = gsap.quickTo(el, 'rotationY', { duration: .7, ease: 'power3' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        ry((x - .5) * 10); rx((.5 - y) * 8);
        el.style.setProperty('--gx', x * 100 + '%'); el.style.setProperty('--gy', y * 100 + '%');
        el.classList.add('is-tilt');
      });
      el.addEventListener('pointerleave', () => { rx(0); ry(0); el.classList.remove('is-tilt'); });
    });
  }
}

// Mở thẳng một trang qua #trang-<tên>
const moThang = ten.indexOf(location.hash.replace('#trang-', ''));
bia.classList.add('dung');
addEventListener('load', () => {
  ScrollTrigger.refresh();
  if (moThang > 0) lenis.scrollTo(diem()[moThang], { immediate: true, force: true });
  capNhat();
});
