{
  const raiz = document.documentElement, $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
  const cab = $('.cab'), marcos = $$('.marco'), anclas = $$('.ancla'), pie = $('.pie'), barra = $('.barra');

  // --- Ventanas y cortinas ---
  // Las pantallas con foto se quedan fijas y las lisas pasan por encima; al irse, destapan la siguiente.
  // Si una pantalla fija es más alta que el monitor, primero se deja leer entera.
  const sonda = document.createElement('div');
  sonda.style.cssText = 'position:fixed;top:0;height:100svh;width:0;visibility:hidden;pointer-events:none';
  document.body.append(sonda);
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let alto = 0;
  const medir = () => {
    alto = (sonda.offsetHeight || innerHeight) - (barra ? barra.offsetHeight : 0);
    for (const m of marcos) m.style.setProperty('--top', Math.min(0, alto - m.offsetHeight) + 'px');
    pintar();
  };

  // --- Cabecera: toma el color de la pantalla que tiene debajo ---
  const enlaces = $$('.cab nav a[href^="#"]');
  let pide = 0;
  const pintar = () => {
    pide = 0;
    let d = anclas[0];
    for (const a of anclas) if (a.getBoundingClientRect().top <= 40) d = a;
    if (pie.getBoundingClientRect().top <= 40) d = pie;
    if (d) {
      cab.style.setProperty('--f', d.dataset.f);
      cab.classList.toggle('claro', 'claro' in d.dataset);
      for (const a of enlaces) a.hash === '#' + d.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    }
    cab.classList.toggle('baja', scrollY > 60);
  };
  addEventListener('scroll', () => { pide ||= requestAnimationFrame(pintar); }, { passive: true });
  addEventListener('resize', medir);
  if (!quieto) raiz.classList.add('apila');
  const ojo = new ResizeObserver(medir);
  marcos.forEach(m => ojo.observe(m.firstElementChild));
  medir();

  // --- Encaje: al soltar a mitad de cambio, termina el paso en la dirección en la que ibas ---
  // Solo con ratón o panel táctil del portátil. Cualquier gesto nuevo lo interrumpe.
  const conRaton = matchMedia('(min-width:821px) and (min-height:600px) and (pointer:fine)');
  let anim = 0, gesto = 0, desde = scrollY;
  const soltar = () => { cancelAnimationFrame(anim); anim = 0; };
  const ir = y => {
    soltar();
    const a = scrollY, d = y - a, t0 = performance.now(), dura = Math.min(850, 380 + Math.abs(d) * .7);
    const paso = t => {
      const k = Math.min(1, (t - t0) / dura), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      scrollTo({ top: a + d * e, behavior: 'instant' });
      anim = k < 1 ? requestAnimationFrame(paso) : 0;
      if (k === 1) desde = y;
    };
    anim = requestAnimationFrame(paso);
  };
  const encajar = () => {
    if (anim || quieto || !document.body.classList.contains('portal') || !conRaton.matches || performance.now() - gesto > 2500) return;
    const y = scrollY, baja = y > desde;
    for (const a of anclas.slice(1)) {
      const fin = a.getBoundingClientRect().top + y, ini = fin - alto;
      if (y > ini + 2 && y < fin - 2) {
        const v = (y - ini) / alto;
        // Si venías leyendo un bloque más alto que la pantalla, primero se enseña su final
        if (baja) ir(v < .07 || (desde < ini - 40 && v < .7) ? ini : fin);
        else ir(v > .93 || (desde > fin + 40 && v > .3) ? fin : ini);
        return;
      }
    }
    desde = y;
  };
  for (const ev of ['wheel', 'keydown', 'pointerdown', 'touchstart']) addEventListener(ev, () => { if (anim) { soltar(); } gesto = performance.now(); }, { passive: true });
  if ('onscrollend' in window) addEventListener('scrollend', encajar);
  else { let q; addEventListener('scroll', () => { clearTimeout(q); q = setTimeout(encajar, 150); }, { passive: true }); }

  // Con el teclado, lo enfocado en una pantalla fija nunca queda tapado por otra
  document.addEventListener('focusin', e => {
    const m = e.target.closest('.marco');
    if (quieto || !m || !e.target.matches(':focus-visible')) return;
    const h = m.firstElementChild, c = e.target.getBoundingClientRect(), dentro = c.top - h.getBoundingClientRect().top;
    const ini = m.previousElementSibling.getBoundingClientRect().top + scrollY;
    const y = ini + Math.max(0, Math.min(Math.max(0, h.offsetHeight - alto), dentro - alto / 2));
    if (Math.abs(y - scrollY) > 4) scrollTo({ top: y, behavior: 'auto' });
  });

  // --- Menú del móvil ---
  const boton = $('.menu'), nav = $('#nav');
  const abrir = si => {
    cab.classList.toggle('abierta', si);
    boton.setAttribute('aria-expanded', si);
    boton.setAttribute('aria-label', si ? 'Cerrar el menú' : 'Abrir el menú');
  };
  boton.addEventListener('click', () => abrir(!cab.classList.contains('abierta')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) abrir(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') abrir(false); });

  // --- Reseñas: pasan solas hasta que alguien las toca ---
  const carril = $('.carril');
  if (carril) {
    const mover = d => {
      const paso = carril.children[1].offsetLeft - carril.children[0].offsetLeft, fin = carril.scrollWidth - carril.clientWidth;
      const x = d > 0 ? (carril.scrollLeft >= fin - 8 ? 0 : carril.scrollLeft + paso) : (carril.scrollLeft <= 8 ? fin : carril.scrollLeft - paso);
      carril.scrollTo({ left: x, behavior: quieto ? 'auto' : 'smooth' });
    };
    let solo = quieto ? 0 : setInterval(() => { if (seVe && !document.hidden) mover(1); }, 4800), seVe = false;
    const parar = () => { clearInterval(solo); solo = 0; };
    new IntersectionObserver(e => { seVe = e[0].isIntersecting; }, { threshold: .6 }).observe(carril);
    for (const ev of ['pointerenter', 'pointerdown', 'focusin', 'touchstart']) carril.addEventListener(ev, parar, { passive: true });
    $$('.bajo button').forEach((b, k) => b.addEventListener('click', () => { parar(); mover(k ? 1 : -1); }));
  }

  // --- Resoluciones: ampliar ---
  const visor = $('.visor');
  if (visor) {
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-ampliar]');
      if (!b) return;
      const i = $('img', b), v = $('img', visor);
      v.src = i.currentSrc || i.src; v.alt = i.alt;
      visor.showModal();
    });
    visor.addEventListener('click', e => { if (e.target === visor || e.target.closest('button')) visor.close(); });
  }

  // --- Mapa: en la web definitiva, al tocarlo carga el mapa interactivo de Google ---
  const mapa = $('.mapa');
  if (mapa && /dagarabogados\.com$/.test(location.hostname)) mapa.addEventListener('click', e => {
    if (mapa.dataset.listo) return;
    e.preventDefault();
    mapa.dataset.listo = 1;
    const f = document.createElement('iframe');
    f.src = mapa.dataset.mapa; f.title = 'Mapa de Google con el despacho'; f.loading = 'lazy';
    mapa.replaceChildren(f);
  });

  // --- Formulario: prepara el mensaje de WhatsApp. No envía ni guarda nada en esta web ---
  const f = $('.wasa');
  if (f) {
    const enlace = $('a.bt', f);
    const pinta = () => {
      const v = n => f.elements[n].value.trim();
      let t = 'Hola, Jorge.' + (v('nombre') ? ' Soy ' + v('nombre') + '.' : '') + ' Te escribo desde tu web por: ' + v('motivo').toLowerCase() + '.';
      if (v('lugar')) t += ' Es en ' + v('lugar') + '.';
      if (v('detalle')) t += '\n' + v('detalle');
      enlace.href = 'https://wa.me/34617447309?text=' + encodeURIComponent(t);
    };
    f.addEventListener('input', pinta);
    f.addEventListener('submit', e => { e.preventDefault(); pinta(); enlace.click(); });
    pinta();
  }

  // --- Solo en la vista previa: páginas que todavía no existen ---
  const aviso = $('.aviso');
  let reloj;
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-pronto]')) return;
    e.preventDefault();
    aviso.textContent = 'Esta página se hace en la siguiente fase.';
    aviso.hidden = false;
    clearTimeout(reloj);
    reloj = setTimeout(() => { aviso.hidden = true; }, 2600);
  });
}

// NIF y correo: salen de js/datos.js
{
  const datos = window.DATOS || {};
  for (const clave of ['nif', 'correo']) {
    const valor = String(datos[clave] || '').trim();
    if (!valor) continue;
    document.querySelectorAll(`[data-dato="${clave}"]`).forEach(e => {
      e.textContent = '';
      if (clave === 'correo') {
        const a = document.createElement('a'); a.href = 'mailto:' + valor; a.textContent = valor; e.append(a);
      } else e.textContent = valor;
    });
    document.querySelectorAll(`[data-con="${clave}"]`).forEach(e => { e.hidden = false; });
  }
}

// Enlaces de la web anterior que siguen circulando (Google, Instagram, tarjetas)
if (document.body.classList.contains('portal')) {
  const alc = document.querySelector('.lista a[href*="alcoholemia"]'), men = document.querySelector('a[href*="abogado-menores"]');
  const antes = { '#servicios': '#delitos', '#faq': '#preguntas', '#blog/juicio-rapido-alcoholemia': alc && alc.href, '#blog/conducir-sin-carnet-consecuencias': alc && alc.href, '#blog/que-hacer-si-detienen-a-mi-hijo': men && men.href };
  const nuevo = antes[location.hash];
  if (nuevo) location.replace(nuevo);
}
