/* =========================================================
   SPEP LangON — 랜딩 v3 GSAP motion (Figma 390:28176)
   참고: toss.im 인터랙션 패턴 + 이전 클린 버전 모션
   - 줄 단위 마스크 리빌 (아래에서 올라오는 헤드라인)
   - 화면 고정(sticky) 상태에서 스크롤로 진행되는 한 화면 전환 4개
     ① How 네이비 화면 → 원형 마스크   ② 두 원이 이어지는 메타볼
     ③ 풀스크린 사진 → 카드 + 휴대폰   ④ 코스 카드 → 풀블리드 사진 → 문의
   ========================================================= */
(() => {
  'use strict';

  const DESIGN_W = 1920;
  const EASE = 'power4.out';
  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- 1. 1920 캔버스를 뷰포트 너비에 맞춤 ---------- */
  const zoom = () => window.innerWidth / DESIGN_W;
  const vhd = () => window.innerHeight / zoom();          // 화면 높이 (디자인 px)
  const fit = () => Math.min(1, vhd() / 1080);            // 1080 프레임 축소 비율
  function fitCanvas() {
    root.style.setProperty('--z', zoom());
    root.style.setProperty('--vhd', `${vhd()}px`);
    root.style.setProperty('--fit', fit());
  }
  fitCanvas();

  if (typeof window.gsap === 'undefined') {
    console.error('[motion] GSAP 로드 실패 — 정적 레이아웃으로 표시합니다.');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { fitCanvas(); ScrollTrigger.refresh(); }, 120);
  });

  /* ---------- 2. 헤더 · 인디케이터 ---------- */
  function setupChrome() {
    const gnb = $('#gnb');
    const indicator = $('#indicator');
    const bars = $$('#indicator i');
    const sections = $$('[data-theme]');
    const HEADER_PROBE = 40;

    const secAt = (y) => sections.find((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }) || null;

    let lastY = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      const top = secAt(HEADER_PROBE);
      const dark = top ? top.dataset.theme === 'dark' : false;
      gnb.classList.toggle('is-dark', dark);
      gnb.classList.toggle('is-solid', !dark && y > 10);
      gnb.classList.toggle('is-hidden', y > lastY && y > 600);
      lastY = y;

      const mid = secAt(window.innerHeight / 2);
      if (mid) {
        const idx = Number(mid.dataset.ind || 7) - 1;
        bars.forEach((b, i) => b.classList.toggle('is-on', i === idx));
        indicator.classList.toggle('is-dark', mid.dataset.theme === 'dark');
        gsap.to(indicator, { autoAlpha: mid.classList.contains('footer') ? 0 : 1, duration: 0.3, overwrite: 'auto' });
      }
    };
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update, onRefresh: update });
    update();
  }

  /* ---------- 3. 공통 리빌: 섹션 헤드 ---------- */
  function headReveal(head, opts = {}) {
    const tl = gsap.timeline({ defaults: { ease: EASE }, ...opts });
    const eb = $('.eyebrow', head);
    if (eb) {
      tl.from($('i', eb), { scale: 0, rotation: -90, duration: 0.8, ease: 'back.out(2.4)' }, 0)
        .from(eb, { autoAlpha: 0, x: -16, duration: 0.8 }, 0.05);
    }
    tl.from($$('.ln > span', head), { yPercent: 112, duration: 1.15, stagger: 0.1 }, 0.12);
    const p = $('.p18', head);
    if (p) tl.from(p, { autoAlpha: 0, y: 28, duration: 1, ease: 'power3.out' }, 0.42);
    return tl;
  }

  function setupReveals() {
    $$('[data-head]').forEach((head) => {
      headReveal(head, { scrollTrigger: { trigger: head, start: 'top 80%' } });
    });
  }

  // 고정 섹션 공통 scrub 설정 (top top → bottom bottom)
  const pinScrub = (sec, extra = {}) => ({ trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true, ...extra });

  /* ---------- 4. 섹션별 모션 ---------- */

  // 01 Hero: 사진이 천천히 줌아웃되며 열리고, 카피가 줄 단위로 올라옴
  function hero() {
    const tl = gsap.timeline({ defaults: { ease: EASE } });
    tl.from('#heroMedia img', { scale: 1.18, duration: 2.6, ease: 'expo.out' }, 0)
      .from('.hero__overlay', { autoAlpha: 0, duration: 1.6, ease: 'power2.out' }, 0)
      .from('.hero__title .ln > span', { yPercent: 112, duration: 1.25, stagger: 0.12 }, 0.3)
      .from('.hero__sub .ln > span', { yPercent: 112, duration: 1, stagger: 0.07 }, 0.6)
      .from('.hero__cta', { autoAlpha: 0, y: 24, duration: 0.9 }, 0.9)
      .from('#heroBar > *', { autoAlpha: 0, y: 14, duration: 0.9, stagger: 0.1 }, 1.05)
      .from('#gnb .gnb__inner', { autoAlpha: 0, y: -20, duration: 1 }, 0.4);
  }

  // 02 → 03: 화면을 덮던 네이비 화면이 원(지름 760)으로 줄어듦.
  //  원 안의 흰 제목과 원 밖의 검은 제목이 같은 자리에 겹쳐 있어, 원의 경계가 지나가는 순간 색이 바뀐다.
  function howCircle() {
    const sec = $('#hc');
    const circle = $('#hcCircle');
    const rStart = () => Math.hypot(960, vhd() / 2) + 40;   // 화면 모서리까지 덮는 반지름
    const rEnd = () => 380 * fit();                          // Figma 원 지름 760
    const state = { r: rStart() };
    const apply = () => {
      circle.style.clipPath = `circle(${state.r}px at 50% 50%)`;
      // 헤더 아래(화면 위쪽)까지 원이 덮고 있으면 어두운 테마
      sec.dataset.theme = state.r > vhd() / 2 - 20 ? 'dark' : 'light';
    };
    apply();

    gsap.set('#hcLine2', { yPercent: 112 });
    gsap.set('#hcBody', { autoAlpha: 0, y: 30 });

    // How 화면 요소는 히어로가 사라지는 동안 스크롤에 맞춰 들어옴
    gsap.set('#hcHeadWhite .ln > span', { yPercent: 112 });
    gsap.set('#hcHeadWhite .eyebrow', { autoAlpha: 0, x: -16 });
    gsap.set('#ghostHow', { autoAlpha: 0 });
    gsap.set('#howQ', { autoAlpha: 0, y: 160, scale: 0.7 });
    gsap.set('#howQ img', { rotation: -20 });
    gsap.to('#howQ img', { y: -14, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });

    // What · Knowing ⇄ Speaking 요소의 시작 상태 (모두 같은 고정 화면 안에 있음)
    const pills = $$('#hcCircle .pill');
    gsap.set('#headWhat .ln > span', { yPercent: 112 });
    gsap.set(['#headWhat .eyebrow', '#headWhat .p18', '#whatBubble', '#ghostWhat', '#bridgeSymbol'], { autoAlpha: 0 });
    gsap.set(pills, { autoAlpha: 0 });
    gsap.to('#whatBubble img', { y: -12, rotation: 2, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });

    // 구간 시작점 (단위: 타임라인 길이, 전체 END)
    const B = 1150;   // ③ 원이 다시 커지며 How 화면(376:22865)
    const C = 1700;   // ④ How → What (376:22852)
    const D = 2650;   // ⑤ S 말풍선이 심벌로 작아지며 Knowing ⇄ Speaking (376:22904)
    const END = 3800;
    const phase = (u) => (u < 200 ? 1 : u < C + 200 ? 2 : u < D + 300 ? 3 : 4);
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: pinScrub(sec, {
      onRefresh: apply,
      onUpdate: (self) => {
        const u = self.progress * END;
        sec.dataset.ind = phase(u);
        if (u > B + 200) sec.dataset.theme = u > D + 250 ? 'light' : 'dark';
      },
    }) });
    // ① 히어로 카피가 위로 빠짐
    tl.to('#heroBar', { autoAlpha: 0, duration: 120 }, 20)
      .to('#heroCopy .ln > span', { yPercent: -120, duration: 200, stagger: 15, ease: 'power2.in' }, 40)
      .to('#heroCopy .hero__cta', { autoAlpha: 0, y: -24, duration: 160, ease: 'power2.in' }, 100)
      // ② 히어로 사진(376:23052 덮개 포함)이 원(지름 760)으로 줄어들며, 원 안이 How 화면으로 바뀜 (376:23022)
      .fromTo(state, { r: rStart }, { r: rEnd, duration: 620, ease: 'power2.inOut', onUpdate: apply, immediateRender: false }, 200)
      .fromTo('#heroMedia', { scale: 1 }, { scale: 1.1, duration: 620, ease: 'power2.inOut', immediateRender: false }, 200)
      .to('#hcHero', { autoAlpha: 0, duration: 320, ease: 'power1.inOut' }, 420)
      .fromTo('#ghostHow', { xPercent: 10 }, { xPercent: -8, duration: 1000, immediateRender: false }, 0)
      .to('#ghostHow', { autoAlpha: 1, duration: 260, ease: 'power1.out' }, 480)
      .to('#howQ', { autoAlpha: 1, y: 0, scale: 1, duration: 300, ease: 'power3.out' }, 500)
      .to('#howQ img', { rotation: 0, duration: 300, ease: 'power3.out' }, 500)
      // 원 안 콘텐츠는 Figma 처럼 75px 위로 (376:23039 의 y -235 + 160)
      .fromTo('#hcInner', { y: 0 }, { y: -75, duration: 620, ease: 'power2.inOut', immediateRender: false }, 200)
      .to('#howQ', { rotation: -6, duration: 300, ease: 'power2.inOut' }, 700)
      // 원 밖으로 드러난 제목의 두 번째 줄과 본문
      .to('#hcLine2', { yPercent: 0, duration: 170, ease: 'power3.out' }, 760)
      .to('#hcBody', { autoAlpha: 1, y: 0, duration: 150, ease: 'power2.out' }, 830)

      // ③ 원이 다시 화면 전체로 커지며 How 화면(376:22865)
      //   글자는 원에 잘리지 않도록 원보다 위로 올리고, 제목 두 줄과 본문(403:30010)은 같은 자리에서 검정 → 흰색으로만 바뀜.
      //   아이브로우만 "Knowing ≠ Using" → "How to Say" 로 교체
      .set('#hcBase', { zIndex: 3 }, B)
      .to('#hcHeadDark .eyebrow', { autoAlpha: 0, y: -16, duration: 140, ease: 'power2.in' }, B)
      .to('#hcHeadDark h2', { color: '#ffffff', duration: 380, ease: 'power1.inOut' }, B + 40)
      .to('#hcBody', { color: '#ffffff', duration: 380, ease: 'power1.inOut' }, B + 40)
      .to('#hcHeadWhite .eyebrow', { autoAlpha: 1, x: 0, duration: 140, ease: 'power3.out' }, B + 260)
      .fromTo(state, { r: rEnd }, { r: rStart, duration: 450, ease: 'power2.inOut', onUpdate: apply, immediateRender: false }, B)
      .to('#hcInner', { y: 0, duration: 450, ease: 'power2.inOut' }, B)
      .to('#howQ', { rotation: 0, duration: 450, ease: 'power2.inOut' }, B)
      .fromTo('#ghostHow', { xPercent: -8 }, { xPercent: 4, duration: 550, immediateRender: false }, B)

      // ④ How → What: 배경 네이비 → 블루, 글자 · 제목 · 3D 아이콘이 같은 자리에서 교체 (이전 How→What 전환과 같은 방식)
      .to('#hwBg', { opacity: 1, duration: 300, ease: 'power1.inOut' }, C)
      .to('#ghostHow', { autoAlpha: 0, xPercent: -14, duration: 220, ease: 'power1.in' }, C)
      .fromTo('#ghostWhat', { autoAlpha: 0, xPercent: 14 }, { autoAlpha: 1, xPercent: 0, duration: 420, ease: 'power2.out', immediateRender: false }, C + 150)
      .to('#hcHeadDark .ln > span', { yPercent: -130, duration: 150, stagger: 25, ease: 'power2.in' }, C)
      .to('#hcBody', { autoAlpha: 0, y: -20, duration: 150, ease: 'power2.in' }, C)
      .to('#hcHeadWhite .eyebrow', { autoAlpha: 0, y: -16, duration: 150, ease: 'power2.in' }, C)
      .fromTo('#headWhat .eyebrow', { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 120, ease: 'power3.out', immediateRender: false }, C + 170)
      .fromTo('#headWhat .ln > span', { yPercent: 112 }, { yPercent: 0, duration: 170, stagger: 40, ease: 'power3.out', immediateRender: false }, C + 190)
      .fromTo('#headWhat .p18', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 150, ease: 'power2.out', immediateRender: false }, C + 260)
      .to('#howQ', { scale: 0.45, rotation: 70, autoAlpha: 0, duration: 280, ease: 'power2.in' }, C)
      .fromTo('#whatBubble', { scale: 0.55, rotation: -30, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 300, ease: 'power3.out', immediateRender: false }, C + 180);
    pills.forEach((p) => {
      const px = Number(p.dataset.px) || 0;
      tl.fromTo(p, { autoAlpha: 0 }, { autoAlpha: 0.3, duration: 200, ease: 'power1.out', immediateRender: false }, C + 120)
        .fromTo(p, { x: -px * 2, y: Math.abs(px) }, { x: 0, y: 0, duration: 580, ease: 'power2.out', immediateRender: false }, C);
    });

    // ⑤ S 말풍선(376:22861)이 작아지며 심벌(376:22910) 자리로 이동하고 심벌로 바뀜 → Knowing ⇄ Speaking (376:22904)
    //   말풍선 안 S 모양 폭 약 333px → 심벌 80px : 배율 0.24 / 중심 y 674 → 514.8 (브리지 792 를 1080 가운데에 둔 좌표)
    tl.to(['#headWhat .eyebrow', '#headWhat .ln > span', '#headWhat .p18'], { autoAlpha: 0, y: -20, duration: 180, ease: 'power2.in' }, D)
      .to('#ghostWhat', { autoAlpha: 0, duration: 200 }, D)
      .to(pills, { autoAlpha: 0, duration: 200 }, D)
      .to('#brStage', { autoAlpha: 1, duration: 320, ease: 'power1.inOut' }, D + 80)
      .to('#whatBubble', { y: -158, scale: 0.24, duration: 620, ease: 'power2.inOut' }, D)
      .to('#whatBubble', { autoAlpha: 0, duration: 90 }, D + 600)
      .fromTo('#bridgeSymbol', { autoAlpha: 0 }, { autoAlpha: 1, duration: 90, immediateRender: false }, D + 560)
      // 메타볼: 떨어져 있던 두 원이 가까워지며 하나로 이어짐 → 마지막에 Figma 원본 패스로 교체
      .fromTo('#gooL', { attr: { cx: 60, rx: 220, ry: 214 } }, { attr: { cx: 300, rx: 288, ry: 280 }, duration: 620, ease: 'power2.out', immediateRender: false }, D + 200)
      .fromTo('#gooR', { attr: { cx: 1140, rx: 220, ry: 214 } }, { attr: { cx: 900, rx: 288, ry: 280 }, duration: 620, ease: 'power2.out', immediateRender: false }, D + 200)
      .fromTo('#gooC', { attr: { rx: 0, ry: 0 } }, { attr: { rx: 150, ry: 118 }, duration: 300, ease: 'power2.out', immediateRender: false }, D + 520)
      .fromTo('#wordK', { x: -280, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 520, ease: 'power3.out', immediateRender: false }, D + 230)
      .fromTo('#wordS', { x: 280, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 520, ease: 'power3.out', immediateRender: false }, D + 230)
      .fromTo('#bridgeGlow', { autoAlpha: 0, scale: 0.3 }, { autoAlpha: 1, scale: 1, duration: 250, ease: 'power2.out', immediateRender: false }, D + 560)
      .fromTo('#blobExact', { opacity: 0 }, { opacity: 1, duration: 60, immediateRender: false }, D + 800)
      .fromTo('#bridgeCap', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 200, ease: 'power2.out', immediateRender: false }, D + 700)
      .to({}, { duration: END - (D + 900) }, D + 900);
  }

  // 06 → 07: 화면을 채운 사진 프레임이 가로 카드(1600×600)로 줄어들고,
  //  사진이 휴대폰을 든 손으로 바뀌며 휴대폰 목업이 아래에서 올라옴. 카피는 같은 자리에서 교체.
  function situation() {
    const sec = $('#sc');
    const endClip = () => {
      const t = vhd() / 2 - 300 * fit();
      const l = 960 - 800 * fit();
      return `inset(${t}px ${l}px ${t}px ${l}px round 40px)`;
    };
    gsap.set('#scCopyB .ln > span', { yPercent: 112 });
    gsap.set('#scCopyB .p18s', { autoAlpha: 0, y: 20 });
    gsap.set('#scPhone', { autoAlpha: 0 });   // 위치 고정, 투명도만 변함

    // 진입: 사진이 살짝 줌아웃되며 들어오고, 카피가 올라옴
    gsap.fromTo('#scA', { scale: 1.14 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top top', scrub: true } });
    gsap.timeline({ defaults: { ease: EASE }, scrollTrigger: { trigger: sec, start: 'top 45%' } })
      .from('#scCopyA .ln > span', { yPercent: 112, duration: 1.15, stagger: 0.1 }, 0)
      .from('#scCopyA .p18s', { autoAlpha: 0, y: 24, duration: 1, ease: 'power3.out' }, 0.3);

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: pinScrub(sec, { onUpdate: (self) => { sec.dataset.theme = self.progress < 0.42 ? 'dark' : 'light'; } }),
    });
    tl.fromTo('#scCard', { clipPath: 'inset(24px 24px 24px 24px round 40px)' }, { clipPath: endClip, duration: 600, ease: 'power2.inOut', immediateRender: false }, 350)
      .fromTo('#scA', { scale: 1 }, { scale: 1.1, duration: 600, ease: 'power2.inOut', immediateRender: false }, 350)
      .to('#scLabelA', { autoAlpha: 0, duration: 120 }, 390)
      // 카피 교체
      .to('#scCopyA .ln > span', { yPercent: -130, duration: 150, stagger: 30, ease: 'power2.in' }, 510)
      .to('#scCopyA .p18s', { autoAlpha: 0, y: -20, duration: 150, ease: 'power2.in' }, 510)
      // 사진 교체: 휴대폰을 든 손 클로즈업이 줌아웃되며 나타남
      .fromTo('#scB', { autoAlpha: 0, scale: 1.25 }, { autoAlpha: 1, scale: 1, duration: 280, ease: 'power2.out', immediateRender: false }, 750)
      .to('#scCopyB .ln > span', { yPercent: 0, duration: 170, stagger: 40, ease: 'power3.out' }, 850)
      .to('#scCopyB .p18s', { autoAlpha: 1, y: 0, duration: 150, ease: 'power2.out' }, 930)
      // 휴대폰 목업: 제자리에서 투명도만 진해지며 등장
      .to('#scPhone', { autoAlpha: 1, duration: 320, ease: 'power1.inOut' }, 810)
      .to({}, { duration: 360 }, 1140);   // 전환이 끝난 화면을 잠시 고정한 채 유지
  }

  // 08 Works: 컬러 블록이 왼쪽에서 채워지고, 글자와 UI 타일이 차례로 들어옴
  function works() {
    $$('.wpanel').forEach((p) => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, scrollTrigger: { trigger: p, start: 'top 82%' } });
      tl.from($('.wpanel__block', p), { scaleX: 0, duration: 1.2 }, 0)
        .from($('.wpanel__no', p), { autoAlpha: 0, y: 12, duration: 0.8 }, 0.35)
        .from($('.wpanel__en', p), { autoAlpha: 0, y: 40, duration: 1 }, 0.4)
        .from([$('.wpanel__ko', p), $('.wpanel__desc', p)], { autoAlpha: 0, x: 40, duration: 1, stagger: 0.08 }, 0.3)
        .from($('.wpanel__tile', p), { autoAlpha: 0, y: 50, scale: 0.96, duration: 1.1 }, 0.45);
    });
  }

  // 09 Courses: 카드가 차례로 올라온 뒤 태그가 톡톡
  function courses() {
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#courses .ccard', start: 'top 85%' } });
    tl.from('.ccard', { y: 140, autoAlpha: 0, duration: 1.3, stagger: 0.12, ease: 'expo.out' })
      .from('.ccard__img img', { scale: 1.2, duration: 1.6, stagger: 0.12, ease: 'expo.out' }, 0)
      .from('.ccard__tags span', { autoAlpha: 0, y: 10, duration: 0.5, stagger: 0.012, ease: 'power2.out' }, 0.6);
  }

  // 09 → 10 → 11 → 12 한 화면 전환 (sticky + scrub) — 단위: 스크롤 px (디자인 기준)
  //  ① 배경이 네이비로 바뀌고 비즈니스 카드 사진만 남음
  //  ② 카드 사진이 화면 전체로 커짐 (clip 확장 + 이미지 배율)
  //  ③ 사진 화면에서 Contact 가 아래에서 올라옴 (화면 한 장만큼 위로 = 스크롤과 같은 느낌)
  const CARD = { left: 723, width: 475, height: 314, centerY: 943 };   // 376:22748 (비즈니스 카드 사진)
  function xpSection() {
    const sec = $('#xp');
    const insetV = () => vhd() / 2 - CARD.height / 2;
    const imgFrom = () => Math.max(475 / 1538, 314 / 1023) / Math.max(1920 / 1538, vhd() / 1023);
    const cardImg = $$('.ccard__img')[1];
    const others = ['#courses .head', '.ccard:nth-of-type(1)', '.ccard:nth-of-type(3)', '.ccard--mid .ccard__body'];
    const contactBits = ['#contactHead .eyebrow', '#contactHead .p18', '#contact .contact__cta', '#contact .qcard'];

    gsap.set('#contactHead .ln > span', { yPercent: 112 });
    gsap.set(contactBits, { autoAlpha: 0 });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: sec, start: () => `top+=${(CARD.centerY - vhd() / 2) * zoom()} top`,
        end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true,
        onUpdate: (self) => {
          sec.dataset.theme = self.progress < 0.08 ? 'light' : 'dark';
          sec.classList.toggle('is-contact', self.progress > 0.8);
        },
      },
    });
    // ① 네이비 배경 + 카드 사진만 남김 (376:22768)
    tl.to(others, { autoAlpha: 0, y: -40, duration: 420, stagger: 30, ease: 'power1.in' }, 80)
      .to('.ccard--mid', { backgroundColor: 'rgba(255,255,255,0)', boxShadow: '0 0 0 rgba(0,0,0,0)', duration: 300 }, 200)
      .to('#xpBg', { opacity: 1, duration: 400, ease: 'power1.inOut' }, 200)
      // ② 카드 사진 → 풀블리드 (376:22779)
      .set('#xpPhoto', { visibility: 'visible' }, 750)
      .set(cardImg, { visibility: 'hidden' }, 750)
      .fromTo('#xpPhoto',
        { clipPath: () => `inset(${insetV()}px ${1920 - CARD.left - CARD.width}px ${insetV()}px ${CARD.left}px round 30px)` },
        { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 900, ease: 'power2.inOut', immediateRender: false }, 750)
      .fromTo('#xpImg', { scale: imgFrom }, { scale: 1, duration: 900, ease: 'power2.inOut', immediateRender: false }, 750)
      .to('#xpOverlay', { opacity: 1, duration: 500, ease: 'power1.inOut' }, 1150)
      // ③ 사진 화면에서 Contact 로 스크롤 (376:22917)
      .to('#xpScroller', { y: () => -vhd(), duration: 900, ease: 'power1.inOut' }, 1950)
      .to('#xpImg', { yPercent: 14, duration: 900, ease: 'power1.inOut' }, 1950)
      .fromTo('#contactSymbol', { y: 260, rotation: -6, scale: 0.92 }, { y: 0, rotation: 0, scale: 1, duration: 1000, ease: 'power2.out', immediateRender: false }, 1950)
      .fromTo('#contactHead .eyebrow', { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 200, ease: 'power3.out', immediateRender: false }, 2450)
      .fromTo('#contactHead .ln > span', { yPercent: 112 }, { yPercent: 0, duration: 300, stagger: 60, ease: 'power3.out', immediateRender: false }, 2480)
      .fromTo(['#contactHead .p18', '#contact .contact__cta'], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 260, stagger: 60, ease: 'power2.out', immediateRender: false }, 2600)
      .fromTo('#contact .qcard', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 320, stagger: 50, ease: 'power3.out', immediateRender: false }, 2400)
      .to({}, { duration: 200 }, 2900);
  }

  function footer() {
    gsap.from('.footer [data-stagger] > *', { y: 40, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: '.footer', start: 'top 85%' } });
    gsap.fromTo('.footer__glow', { xPercent: 20, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, ease: 'none',
      scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }

  /* ---------- 5. 실행 ---------- */
  setupChrome();
  if (reduce) return;
  hero();
  setupReveals();
  howCircle();
  situation();
  works();
  courses();
  xpSection();
  footer();

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
