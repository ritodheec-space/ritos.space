/* V13 scroll motion: Lenis smooth scroll + GSAP ScrollTrigger.
   Text layers fade up out of a soft blur; picture layers rise and settle,
   then drift a touch (parallax) while their slide crosses the screen.
   prefers-reduced-motion: no smooth scroll, no motion, everything visible. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var videos = [].slice.call(document.querySelectorAll('.el-video'));

  // videos play while on screen (muted, like a web page), controls stay for sound
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && !reduce) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else if (!e.isIntersecting) v.pause();
      });
    }, { threshold: 0.35 });
    videos.forEach(function (v) { vio.observe(v); });
  }

  if (reduce || !window.gsap || !window.ScrollTrigger) return;
  document.documentElement.classList.add('v13-anim');
  gsap.registerPlugin(ScrollTrigger);

  if (window.Lenis) {
    var lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    window.v13lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  function frac(el, k) { return parseFloat(el.style[k]) / 100 || 0; }

  document.querySelectorAll('.sl').forEach(function (sl, si) {
    var els = [].slice.call(sl.querySelectorAll('.el'));
    if (!els.length) {
      // a slide that is one picture: it settles in as it arrives
      var bg = sl.querySelector('.bg');
      gsap.fromTo(bg, { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: sl, start: 'top 85%', once: true } });
      return;
    }
    els.sort(function (a, b) { return frac(a, 'top') - frac(b, 'top') || frac(a, 'left') - frac(b, 'left'); });

    var tl = gsap.timeline({
      scrollTrigger: { trigger: sl, start: 'top 78%', once: true }
    });
    els.forEach(function (el, i) {
      var at = Math.min(i * 0.09, 0.8);
      if (el.classList.contains('el-text')) {
        // the text layer carries its own backdrop, so it only fades (no shift)
        tl.fromTo(el, { opacity: 0, filter: 'blur(10px)' },
          { opacity: 1, filter: 'blur(0px)', duration: 1.0, ease: 'power2.out', clearProps: 'filter' }, at);
      } else {
        tl.fromTo(el, { opacity: 0, y: 46, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 1.25, ease: 'expo.out' }, at);
      }
    });

    // gentle parallax for big pictures only
    els.forEach(function (el) {
      if (!el.classList.contains('el-img')) return;
      var area = frac(el, 'width') * frac(el, 'height');
      if (area < 0.06 || area > 0.7) return;
      gsap.fromTo(el, { yPercent: 2.5 }, {
        yPercent: -2.5, ease: 'none',
        scrollTrigger: { trigger: sl, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  });

  // images load lazily: keep trigger positions right as slides fill in
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
