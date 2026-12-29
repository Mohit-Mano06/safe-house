// GSAP and canvas own per-frame transforms. React owns navigation and screen state.
export function mountMotion(root) {
  const { gsap, ScrollTrigger } = window
  if (!gsap || !ScrollTrigger) return () => {}
  const abort = new AbortController(),
    observers = []
  const listen = (target, type, fn, opts = {}) =>
    target.addEventListener(type, fn, { ...opts, signal: abort.signal })
  const observe = (fn) => {
    const o = new ResizeObserver(fn)
    observers.push(o)
    return o
  }
  const isCovered = () => location.pathname !== '/'
  let dispose
  const context = gsap.context(() => {
    gsap.registerPlugin(ScrollTrigger)
    const $ = (s) => root.querySelector(s),
      all = (s) => Array.from(root.querySelectorAll(s))
    const landing = $('#landing'),
      scene = $('.scene'),
      intro = $('.intro'),
      outro = $('.outro'),
      art = $('.assembled'),
      canvas = $('canvas'),
      ctx = canvas.getContext('2d'),
      cards = all('.task'),
      rows = all('.row')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let still = reduced.matches,
      W,
      H,
      D,
      emblem,
      layout = [],
      progress = 0,
      clock = 0,
      aimX = 0,
      aimY = 0,
      mx = 0,
      my = 0,
      prev = 0,
      lastDraw = 0
    const clamp = (x) => Math.min(1, Math.max(0, x)),
      ease = (x) => x * x * (3 - 2 * x),
      at = (a, b) => ease(clamp((progress - a) / (b - a))),
      mix = (a, b, k) => a + (b - a) * k
    function measure() {
      W = scene.clientWidth
      H = scene.clientHeight
      D = Math.min(1.75, devicePixelRatio)
      canvas.width = W * D
      canvas.height = H * D
      ctx.setTransform(D, 0, 0, D, 0, 0)
      emblem = art.offsetWidth
      const mobile = W <= 680
      const ctaBottom = intro.offsetTop + intro.offsetHeight
      const spread = Math.min(W * (mobile ? 0.229 : 0.308), 395, H * (mobile ? 0.44 : 0.415))
      layout = cards.map((card, i) => {
        const w = card.offsetWidth,
          h = card.offsetHeight
        const top = Math.max(ctaBottom + h / 2 + H * 0.046, H * (mobile ? 0.635 : 0.702))
        const lower = mobile
          ? Math.min(H * 0.825, top + h + H * 0.018)
          : Math.min(H * 0.807, top + H * 0.075)
        return {
          w,
          h,
          x: W / 2 + (i - 1) * spread,
          y: i === 1 ? top : lower,
          angle: [-8, 0, 8][i],
          destX: W / 2 + ([-7, -35, -35][i] * emblem) / 512,
          destY: 0.41 * H + ([-6, 54, 114][i] * emblem) / 512,
          destW: ([222, 222, 166][i] * emblem) / 512,
        }
      })
      render()
      draw()
    }
    function render() {
      if (!layout.length) return
      const away = at(0.02, 0.33),
        end = at(0.79, 0.97)
      intro.style.opacity = 1 - away
      intro.style.transform = 'translateY(' + -away * H * 0.115 + 'px)'
      intro.inert = away > 0.5
      intro.style.visibility = away === 1 ? 'hidden' : 'visible'
      outro.hidden = end === 0
      outro.style.opacity = end
      outro.inert = end < 0.5
      outro.style.transform = 'translateY(' + (1 - end) * 28 + 'px)'
      cards.forEach((el, i) => {
        const { w, h, x, y, angle, destX, destY, destW } = layout[i]
        const align = at(0.04 + 0.03 * i, 0.53 + 0.03 * i),
          shrink = at(0.27, 0.65),
          fade = at(0.48 + 0.025 * i, 0.64 + 0.025 * i),
          float = (1 - align) * (still ? 0 : 1)
        const cx =
          mix(x, destX, align) +
          float *
            ((Math.sin(clock * 0.52 + i * 3) * 4 + mx * (i === 1 ? 7 : 13)) * (W < 680 ? 0.25 : 1))
        const cy = mix(y, destY, align) + float * (Math.sin(clock * 0.78 + i * 2.1) * 6 + my * 8)
        el.style.transform =
          'translate3d(' +
          (cx - w / 2) +
          'px,' +
          (cy - h / 2) +
          'px,0) rotate(' +
          angle * (1 - align) +
          'deg) scale(' +
          mix(1, destW / w, shrink) +
          ',' +
          mix(1, (emblem * 48) / 512 / h, shrink) +
          ')'
        el.style.opacity = 1 - fade
        el.firstElementChild.style.opacity = 1 - at(0.26, 0.49)
        rows[i].style.opacity = fade
      })
      $('#cut').setAttribute('height', 225 * at(0.6, 0.82))
      $('#peak').style.opacity = at(0.71, 0.86)
      canvas.style.opacity = 1 - 0.78 * at(0.08, 0.69)
      const back = progress > 0.65
      if ($('#scroll').dataset.back !== String(back)) {
        $('#scroll').dataset.back = String(back)
        $('#scroll span').textContent = back ? 'Explore the workflow' : 'Scroll to assemble'
        $('#scroll path').setAttribute('d', back ? 'm6 9 6 6 6-6' : 'm6 9 6 6 6-6')
      }
    }
    // Two fans of fine curved light trails, with an open center for the type.
    function draw() {
      ctx.clearRect(0, 0, W, H)
      const t = clock * 0.36
      for (let side = 0; side < 2; side++) {
        ctx.save()
        if (side) {
          ctx.translate(W, 0)
          ctx.scale(-1, 1)
        }
        const rgb = side ? '61,125,255' : '65,233,190'
        const grad = ctx.createLinearGradient(0, 0, W * 0.65, 0)
        grad.addColorStop(0, 'rgba(' + rgb + ',.55)')
        grad.addColorStop(0.4, 'rgba(' + rgb + ',.36)')
        grad.addColorStop(1, 'rgba(' + rgb + ',0)')
        ctx.strokeStyle = grad
        for (let j = 0; j < 51; j++) {
          let u = j / 50,
            v = Math.sin(t + side * 1.7 + u * 2) * 0.024
          ctx.globalAlpha = 0.21 + 0.52 * Math.pow(Math.sin(Math.PI * u), 3)
          ctx.lineWidth = 0.8
          ctx.beginPath()
          ctx.moveTo(-0.04 * W, H * (0.3 + u * 0.52 + v + 0.04 * side))
          ctx.bezierCurveTo(
            W * 0.13,
            H * (0.35 + 0.65 * u + v),
            W * 0.15,
            H * (0.95 - u * 0.39 + v),
            W * 0.39,
            H * (0.78 + 0.09 * u + v),
          )
          ctx.bezierCurveTo(
            W * 0.49,
            H * (0.73 + 0.22 * u + v),
            W * 0.58,
            H * 0.93,
            W * 0.72,
            H * 0.76,
          )
          ctx.stroke()
        }
        ctx.restore()
      }
    }
    function motion() {
      document.body.classList.toggle('still', still)
      const label = still ? 'Play motion' : 'Pause motion'
      $('#motion').title = label
      $('#motion').setAttribute('aria-label', label)
      $('#pause').setAttribute('d', still ? 'M7 4l12 8-12 8Z' : 'M8 6v12m8-12v12')
      render()
      draw()
    }
    $('#motion').onclick = () => {
      still = !still
      motion()
    }
    listen(reduced, 'change', (e) => {
      still = e.matches
      motion()
    })
    scene.onpointermove = (e) => {
      aimX = e.clientX / W - 0.5
      aimY = e.clientY / H - 0.5
    }
    scene.onpointerleave = () => {
      aimX = aimY = 0
    }
    measure()
    motion()
    observe(measure).observe(scene)
    document.fonts.ready.then(() => {
      if (!abort.signal.aborted) measure()
    })
    const trigger = ScrollTrigger.create({
      trigger: landing,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (s) => {
        progress = s.progress
        render()
      },
    })
    const step = (t) => {
      const delta = Math.min(0.05, t - prev)
      prev = t
      if (still || document.hidden || isCovered() || progress > 0.98) return
      clock += delta
      mx += (aimX - mx) * 0.06
      my += (aimY - my) * 0.06
      render()
      if (t - lastDraw > 0.04) {
        draw()
        lastDraw = t
      }
    }
    gsap.ticker.add(step)
    function go(y) {
      if (smooth) smooth.scrollTo(y, { duration: 1.05 })
      else scrollTo({ top: y, behavior: still || reduced.matches ? 'instant' : 'smooth' })
    }
    $('#scroll').onclick = () =>
      go(progress > 0.65 ? document.querySelector('#workflow').offsetTop : trigger.end)
    $('.brand').onclick = (e) => {
      e.preventDefault()
      go(0)
    }

    const workflow = $('#workflow'),
      stages = all('.demo')
    function revealFlow() {
      go(workflow.offsetTop)
    }
    $('.jump').onclick = (e) => {
      e.preventDefault()
      revealFlow()
    }
    $('#topAgain').onclick = () => go(0)
    const quiet = () => still || reduced.matches
    let pulse
    function signal(source) {
      pulse?.kill()
      gsap.set(stages, { '--flash': 0 })
      gsap.set('.linkWire i', { opacity: 0 })
      if (!source || quiet()) return
      const wire = source.querySelector('.linkWire i'),
        next = source.nextElementSibling
      pulse = gsap.timeline({ delay: 0.32 })
      if (wire) {
        pulse
          .set(wire, { left: '0%', opacity: 1 })
          .to(wire, { left: '100%', duration: 0.38, ease: 'power1.inOut' })
          .set(wire, { opacity: 0 })
          .to(next, { '--flash': 0.55, duration: 0.15 })
          .to(next, { '--flash': 0, duration: 0.56 })
      }
      if (workflow.classList.contains('complete')) {
        pulse
          .to(
            stages.slice().reverse(),
            { '--flash': 0.49, duration: 0.19, stagger: 0.105 },
            wire ? '>-.25' : 0.23,
          )
          .to(stages.slice().reverse(), { '--flash': 0, duration: 0.65, stagger: 0.105 }, '<.19')
      }
    }

    all('.enter').forEach((link) => {
      link.onpointermove = (e) => {
        if (quiet() || e.pointerType !== 'mouse') return
        const box = link.getBoundingClientRect()
        link.style.setProperty('--tx', (e.clientX - box.left - box.width / 2) * 0.038 + 'px')
        link.style.setProperty('--ty', (e.clientY - box.top - box.height / 2) * 0.08 + 'px')
      }
      link.onpointerleave = () => {
        link.style.removeProperty('--tx')
        link.style.removeProperty('--ty')
      }
    })
    const entrance = gsap.from(stages, {
      y: 22,
      opacity: 0,
      stagger: 0.09,
      duration: 0.65,
      ease: 'power2.out',
      paused: true,
      clearProps: 'transform,opacity',
    })
    ScrollTrigger.create({
      trigger: '.panels',
      start: 'top 94%',
      once: true,
      onEnter: () => entrance.play(),
    })
    function syncFlow() {
      if (quiet()) {
        entrance.progress(1)
        signal(null)
        workflow.style.setProperty('--wash', 1)
      }
    }
    syncFlow()
    listen($('#motion'), 'click', syncFlow)
    listen(reduced, 'change', syncFlow)
    ScrollTrigger.create({
      trigger: workflow,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (s) => {
        if (!quiet())
          workflow.style.setProperty('--wash', 0.5 + 0.5 * Math.sin(Math.PI * s.progress))
      },
    })

    const bar = $('nav'),
      menu = $('#menu'),
      aboutSection = $('#about'),
      sections = all('.sections a')
    function setMenu(open) {
      bar.classList.toggle('menuOpen', open)
      menu.setAttribute('aria-expanded', String(open))
      menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
    }
    menu.onclick = (e) => {
      const opening = !bar.classList.contains('menuOpen')
      setMenu(opening)
      if (opening && e.detail === 0) sections[0].focus()
    }
    listen(document, 'click', (e) => {
      if (!menu.contains(e.target)) setMenu(false)
    })
    listen(document, 'keydown', (e) => {
      if (e.key === 'Escape' && bar.classList.contains('menuOpen')) {
        setMenu(false)
        menu.focus()
      }
    })
    bar.onfocusout = (e) => {
      if (!bar.contains(e.relatedTarget)) setMenu(false)
    }
    all('a[href="#about"],footer a[href="#workflow"],footer .brand').forEach((link) => {
      link.onclick = (e) => {
        e.preventDefault()
        go(link.hash === '#top' ? 0 : $(link.hash).offsetTop)
      }
    })
    function activeSection() {
      const pos = scrollY + innerHeight * 0.38
      const index = pos >= aboutSection.offsetTop ? 1 : pos >= workflow.offsetTop ? 0 : -1
      sections.forEach((a, i) => {
        if (i === index) a.setAttribute('aria-current', 'location')
        else a.removeAttribute('aria-current')
      })
    }
    listen(window, 'scroll', activeSection, { passive: true })
    activeSection()
    const logoCanvas = $('#dots'),
      fallback = $('.fallback'),
      ink = logoCanvas.getContext('2d')
    const pushField = { x: 0, y: 0, force: 0 }
    let points = [],
      assembled = 0
    function paintLogo(f) {
      assembled = f
      if (!points.length) return
      ink.clearRect(0, 0, 1024, 1024)
      for (const [x, y, delay, angle, color] of points) {
        const a = clamp((f - delay) / 0.47),
          spread = (1 - a) ** 3 * 88
        if (a === 0) continue
        ink.globalAlpha = a
        let px = x + Math.cos(angle) * spread,
          py = y + Math.sin(angle) * spread
        if (pushField.force && f > 0.99) {
          const dx = x - pushField.x,
            dy = y - pushField.y,
            d2 = dx * dx + dy * dy
          if (d2 < 32400) {
            const amount = pushField.force * 0.82 * (1 - d2 / 32400) ** 3
            px += dx * amount
            py += dy * amount
          }
        }
        ink.beginPath()
        ink.arc(px, py, 3.85 * a, 0, Math.PI * 2)
        ink.fillStyle = color
        ink.fill()
      }
      ink.globalAlpha = 1
    }
    function sampleEmblem() {
      if (points.length || !fallback.naturalWidth) return
      const mask = document.createElement('canvas')
      mask.width = mask.height = 512
      const m = mask.getContext('2d')
      m.drawImage(fallback, 0, 0, 512, 512)
      const alpha = m.getImageData(0, 0, 512, 512).data
      logoCanvas.width = logoCanvas.height = 1024
      for (let y = 0; y < 512; y += 5)
        for (let x = 0; x < 512; x += 5) {
          const i = (y * 512 + x) * 4
          if (alpha[i + 3] < 120 || Math.max(alpha[i + 1], alpha[i + 2]) < 173) continue
          const shine = clamp((x + y - 150) / 560)
          const color =
            alpha[i] < 110
              ? 'rgb(77,239,191)'
              : 'rgb(' +
                Math.round(106 - 36 * shine) +
                ',' +
                Math.round(247 - 112 * shine) +
                ',' +
                Math.round(196 + 59 * shine) +
                ')'
          points.push([x * 2, y * 2, (x + y) * 0.00059, (x * 19 + y * 11) % 31, color])
        }
      if (points.length) {
        fallback.hidden = true
        paintLogo(assembled)
      }
    }
    fallback.onload = sampleEmblem
    if (fallback.complete) sampleEmblem()

    // Keep the section in view while its own clock drives the reveal.
    const story = $('.story'),
      copyEls = all('.copy .kicker,#storyTitle span,.copy p'),
      blueprint = $('.blueprint')
    let smooth = null,
      logoTween,
      played = false,
      wordsPlayed = false,
      scrollFrame = 0
    const driveScroll = (t) => smooth?.raf(t * 1000)
    function syncScrolling() {
      const enabled = !still && !reduced.matches && !isCovered()
      if (!enabled && smooth) {
        gsap.ticker.remove(driveScroll)
        smooth.destroy()
        smooth = null
      }
      if (enabled && !smooth && window.Lenis) {
        smooth = new Lenis({
          lerp: 0.106,
          smoothWheel: true,
          syncTouch: false,
          autoRaf: false,
          wheelMultiplier: 0.94,
        })
        smooth.on('scroll', ScrollTrigger.update)
        gsap.ticker.add(driveScroll)
      }
    }
    function revealLogo() {
      logoTween?.kill()
      if (still || reduced.matches) {
        paintLogo(1)
        return
      }
      const state = { value: 0 }
      logoTween = gsap.to(state, {
        value: 1,
        duration: 1.85,
        ease: 'power1.inOut',
        onUpdate: () => paintLogo(state.value),
      })
    }
    function storyMotion() {
      scrollFrame = 0
      const staticView = still || reduced.matches
      const b = blueprint.getBoundingClientRect(),
        t = $('#storyTitle').getBoundingClientRect()
      if (staticView) {
        gsap.killTweensOf(copyEls)
        gsap.set(copyEls, { clearProps: 'transform,opacity,filter' })
        if (assembled !== 1) revealLogo()
        played = wordsPlayed = true
      } else {
        if (t.top > innerHeight * 1.03 || t.bottom < -innerHeight * 0.32) wordsPlayed = false
        if (!wordsPlayed && t.top < innerHeight * 0.68 && t.bottom > innerHeight * 0.14) {
          wordsPlayed = true
          gsap.fromTo(
            copyEls,
            { opacity: 0, y: 20, filter: 'blur(5px)' },
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              duration: 0.74,
              stagger: 0.105,
              ease: 'power3.out',
              overwrite: true,
              clearProps: 'filter,transform,opacity',
            },
          )
        }
        if (b.top > innerHeight || b.bottom < 0) {
          if (played) {
            logoTween?.kill()
            paintLogo(0)
            played = false
          }
        }
        if (
          !played &&
          b.top + b.height * 0.5 < innerHeight * 0.73 &&
          b.bottom > innerHeight * 0.26
        ) {
          played = true
          revealLogo()
        }
      }
      const horizon = $('#invite').getBoundingClientRect()
      const h = staticView
        ? 1
        : ease(clamp((innerHeight - horizon.top) / Math.min(horizon.height, innerHeight * 0.8)))
      $('.horizon').style.transform = 'translateY(' + (1 - h) * 75 + 'px)'
      $('.horizon').style.opacity = h
    }
    function queueMotion() {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(storyMotion)
    }
    function syncMotion() {
      syncScrolling()
      ScrollTrigger.refresh()
      queueMotion()
    }
    observe(() => {
      story.style.setProperty('--storyHeight', story.offsetHeight + 'px')
      queueMotion()
    }).observe(story)
    listen(window, 'scroll', queueMotion, { passive: true })
    listen(window, 'resize', queueMotion)
    listen(window, 'safehouse:route', syncScrolling)
    listen($('#motion'), 'click', syncMotion)
    $('#revealAgain').onclick = () => {
      played = true
      revealLogo()
    }
    listen(reduced, 'change', syncMotion)
    syncScrolling()
    storyMotion()
    const loader = document.querySelector('#lenis-loader')
    if (loader) listen(loader, 'load', syncScrolling)
    const strip = $('.sections')
    function movePill() {
      const item = strip.querySelector('[aria-current]')
      strip.style.setProperty('--show', item ? 1 : 0)
      const tab = item || sections[0]
      if (!tab.offsetWidth) return
      for (const [key, value] of Object.entries({
        x: tab.offsetLeft,
        y: tab.offsetTop,
        w: tab.offsetWidth,
        h: tab.offsetHeight,
      }))
        strip.style.setProperty('--pill-' + key, value + 'px')
    }
    observe(movePill).observe(strip)
    sections.forEach((tab) => observe(movePill).observe(tab))
    let currentTab
    function trackNav() {
      const active = strip.querySelector('[aria-current]')
      if (active !== currentTab) {
        currentTab = active
        movePill()
      }
    }
    listen(window, 'scroll', trackNav, { passive: true })
    listen(window, 'resize', () => {
      activeSection()
      movePill()
    })
    movePill()
    listen(scene, 'pointermove', (e) => {
      if (quiet() || e.pointerType !== 'mouse' || progress > 0.5) return
      cards.forEach((card) => {
        const r = card.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width,
          y = (e.clientY - r.top) / r.height
        card.style.setProperty('--cx', x * 100 + '%')
        card.style.setProperty('--cy', y * 100 + '%')
        card.style.setProperty('--shine', clamp(2 - 1.7 * Math.hypot(x - 0.5, y - 0.5)))
      })
    })
    listen(scene, 'pointerleave', () => cards.forEach((c) => c.style.removeProperty('--shine')))
    const invite = $('#invite')
    invite.onpointermove = (e) => {
      if (quiet() || e.pointerType !== 'mouse') return
      const r = invite.getBoundingClientRect()
      invite.style.setProperty('--drift', ((e.clientX - r.left) / r.width - 0.5) * 15 + '%')
    }
    invite.onpointerleave = () => invite.style.removeProperty('--drift')
    listen($('#invite .enter'), 'click', (e) => {
      if (quiet() || e.ctrlKey || e.metaKey || e.shiftKey) return
      invite.classList.add('departing')
      setTimeout(() => invite.classList.remove('departing'), 500)
    })
    const nudge = (props) => {
      gsap.to(pushField, {
        ...props,
        duration: 0.32,
        ease: 'power2.out',
        overwrite: true,
        onUpdate: () => paintLogo(assembled),
      })
    }
    listen(blueprint, 'pointermove', (e) => {
      if (quiet() || e.pointerType !== 'mouse' || assembled < 0.99) return
      const r = logoCanvas.getBoundingClientRect()
      const x = ((e.clientX - r.left) * 1024) / r.width,
        y = ((e.clientY - r.top) * 1024) / r.height
      if (!pushField.force) Object.assign(pushField, { x, y })
      nudge({ x, y, force: 1 })
    })
    listen(blueprint, 'pointerleave', () => {
      if (pushField.force) nudge({ force: 0 })
    })
    function clearField() {
      gsap.killTweensOf(pushField)
      pushField.force = 0
      paintLogo(assembled)
    }
    listen($('#motion'), 'click', clearField)
    listen(reduced, 'change', clearField)
    listen(window, 'safehouse:route', clearField)

    listen(root, 'stage-change', (event) => signal(event.detail))
    dispose = () => {
      abort.abort()
      observers.forEach((o) => o.disconnect())
      gsap.ticker.remove(step)
      gsap.ticker.remove(driveScroll)
      smooth?.destroy()
      cancelAnimationFrame(scrollFrame)
      logoTween?.kill()
      pulse?.kill()
      gsap.killTweensOf([pushField, ...copyEls])
      fallback.onload = null
      document.body.classList.remove('still')
    }
  }, root)
  return () => {
    dispose()
    context.revert()
  }
}
