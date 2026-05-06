/* ===========================================================
   Eren Albeniz — portfolio motion
   GSAP + ScrollTrigger. Subtle, never showy.
   =========================================================== */

gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
const easeOut = 'expo.out';

// js-ready class is added inside boot, after fonts are ready, so static
// HTML stays visible if JS never runs.

/* -----------------------------------------------------------
   1. Hero title — handled in CSS via @keyframes lineReveal.
   JS no longer touches it.
   ----------------------------------------------------------- */

/* -----------------------------------------------------------
   2. Generic data-reveal — fade + lift
   ----------------------------------------------------------- */
function revealOnScroll() {
  document.querySelectorAll('[data-reveal]').forEach((el) => {
    gsap.fromTo(
      el,
      { autoAlpha: 0, y: 24 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 1.1,
        ease: easeOut,
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true,
        },
      },
    );
  });
}

/* -----------------------------------------------------------
   3. data-split (headlines other than hero) — word-level
   ----------------------------------------------------------- */
function splitWords(el) {
  // skip if hero (already handled) or already split
  if (el.classList.contains('hero__title') || el.dataset.splitDone) return;
  el.dataset.splitDone = '1';

  const walk = (node) => {
    const out = [];
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) {
        const text = child.textContent;
        const parts = text.split(/(\s+)/);
        parts.forEach((p) => {
          if (p.match(/^\s+$/)) {
            out.push(document.createTextNode(p));
          } else if (p.length) {
            const word = document.createElement('span');
            word.className = 'word';
            word.style.display = 'inline-block';
            word.style.willChange = 'transform, opacity';
            word.textContent = p;
            out.push(word);
          }
        });
      } else if (child.nodeType === 1) {
        const wrapper = child.cloneNode(false);
        const inner = walk(child);
        inner.forEach((n) => wrapper.appendChild(n));
        out.push(wrapper);
      }
    });
    return out;
  };

  const replacement = walk(el);
  el.innerHTML = '';
  replacement.forEach((n) => el.appendChild(n));
}

function revealSplits() {
  document.querySelectorAll('[data-split]').forEach((el) => {
    if (el.classList.contains('hero__title')) return;
    splitWords(el);
    const words = el.querySelectorAll('.word');
    gsap.fromTo(
      words,
      { yPercent: 60, autoAlpha: 0 },
      {
        yPercent: 0,
        autoAlpha: 1,
        duration: 1.1,
        ease: easeOut,
        stagger: 0.04,
        scrollTrigger: {
          trigger: el,
          start: 'top 82%',
          once: true,
        },
      },
    );
  });
}

/* -----------------------------------------------------------
   4. Hero parallax — slow drift on scroll
   ----------------------------------------------------------- */
function heroParallax() {
  const visual = document.querySelector('.hero__visual');
  const lockup = document.querySelector('.hero__lockup');
  if (!visual) return;

  gsap.to(visual, {
    yPercent: 18,
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero',
      start: 'top top',
      end: 'bottom top',
      scrub: 0.6,
    },
  });

  if (lockup) {
    gsap.to(lockup, {
      yPercent: -8,
      autoAlpha: 0.4,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: 0.6,
      },
    });
  }
}

/* -----------------------------------------------------------
   5. Case media — vertical parallax on scroll
   ----------------------------------------------------------- */
function caseParallax() {
  document.querySelectorAll('.case__media img').forEach((img) => {
    gsap.fromTo(
      img,
      { yPercent: -8, scale: 1.08 },
      {
        yPercent: 8,
        scale: 1.08,
        ease: 'none',
        scrollTrigger: {
          trigger: img.closest('.case'),
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.5,
        },
      },
    );
  });
}

/* -----------------------------------------------------------
   6. Bento — mouse-follow glow via CSS vars
   ----------------------------------------------------------- */
function bentoGlow() {
  document.querySelectorAll('.bento__cell').forEach((cell) => {
    cell.addEventListener('pointermove', (e) => {
      const r = cell.getBoundingClientRect();
      const mx = ((e.clientX - r.left) / r.width) * 100;
      const my = ((e.clientY - r.top) / r.height) * 100;
      cell.style.setProperty('--mx', mx + '%');
      cell.style.setProperty('--my', my + '%');
    });
  });
}

/* -----------------------------------------------------------
   7. Magnetic CTA — pull toward cursor (no React = use rAF)
   ----------------------------------------------------------- */
function magnetic() {
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const strength = 0.18;
    let raf = null;
    let target = { x: 0, y: 0 };
    let current = { x: 0, y: 0 };

    const tick = () => {
      current.x += (target.x - current.x) * 0.18;
      current.y += (target.y - current.y) * 0.18;
      el.style.transform = `translate(${current.x}px, ${current.y}px)`;
      if (Math.abs(target.x - current.x) > 0.05 || Math.abs(target.y - current.y) > 0.05) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = null;
      }
    };

    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      target.x = (e.clientX - cx) * strength;
      target.y = (e.clientY - cy) * strength;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    el.addEventListener('pointerleave', () => {
      target = { x: 0, y: 0 };
      if (!raf) raf = requestAnimationFrame(tick);
    });
  });
}

/* -----------------------------------------------------------
   8. Nav — hide on scroll down, show on scroll up
   ----------------------------------------------------------- */
function navAutoHide() {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  let lastY = window.scrollY;
  let ticking = false;

  const update = () => {
    const y = window.scrollY;
    const dy = y - lastY;
    if (y < 80) {
      nav.style.transform = 'translateY(0)';
    } else if (dy > 6) {
      nav.style.transform = 'translateY(-110%)';
    } else if (dy < -6) {
      nav.style.transform = 'translateY(0)';
    }
    lastY = y;
    ticking = false;
  };

  nav.style.transition = 'transform 0.5s ' + ease;
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    },
    { passive: true },
  );
}

/* -----------------------------------------------------------
   9. Hero video — pause when off-screen to save battery
   ----------------------------------------------------------- */
function heroVideoLifecycle() {
  const v = document.getElementById('heroVideo');
  if (!v) return;
  // ensure autoplay on mobile
  v.play().catch(() => {});

  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) v.play().catch(() => {});
      else v.pause();
    },
    { threshold: 0.1 },
  );
  io.observe(v);
}

/* -----------------------------------------------------------
   boot
   ----------------------------------------------------------- */
function boot() {
  document.documentElement.classList.add('js-ready');

  if (reduceMotion) {
    document.querySelectorAll('[data-reveal]').forEach((el) => {
      el.style.opacity = 1;
      el.style.transform = 'none';
    });
    return;
  }

  revealOnScroll();
  revealSplits();
  heroParallax();
  caseParallax();
  bentoGlow();
  magnetic();
  navAutoHide();
  heroVideoLifecycle();

  ScrollTrigger.refresh();
}

window.addEventListener('DOMContentLoaded', () => {
  // Wait for fonts so split-line metrics are correct, with a safety timeout.
  const ready = (document.fonts && document.fonts.ready) || Promise.resolve();
  Promise.race([ready, new Promise((r) => setTimeout(r, 1500))]).then(boot);
});
