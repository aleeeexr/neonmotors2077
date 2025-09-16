// -------- Utilidades UI --------
function setActiveNav() {
  const path = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('nav a').forEach(a => {
    if (a.getAttribute('href').endsWith(path)) a.classList.add('active');
  });
}
document.addEventListener('DOMContentLoaded', setActiveNav);

// Resplandor al enfocar inputs
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('input, select, textarea').forEach(el => {
    el.addEventListener('focus', () => el.style.boxShadow = '0 0 12px rgba(0,240,255,.55), 0 0 24px rgba(255,45,253,.35)');
    el.addEventListener('blur', () => el.style.boxShadow = '');
  });
});

// -------- Index: cargar noticias (placeholder) --------
async function cargarNoticias() {
  const cont = document.getElementById('news');
  if (!cont) return;
  try {
    const resp = await fetch('noticias.json');
    const data = await resp.json();
    let html = '';
    if (data.destacada) {
      html += `
        <article class="card news-item news-destacada" style="margin-bottom:2.2em;padding:1.5em 1.2em 1.2em 1.2em;background:linear-gradient(120deg,rgba(0,240,255,0.10),rgba(255,45,253,0.08));box-shadow:0 4px 32px #00f0ff22;">
          <span class="badge" style="font-size:1.1em;">${data.destacada.fecha}</span>
          <h2 style="font-size:2em;margin-bottom:0.5em;">${data.destacada.titulo}</h2>
          <img src="${data.destacada.imagen}" alt="${data.destacada.titulo}" style="max-width:100%;border-radius:12px;margin-bottom:1em;box-shadow:0 0 32px #00f0ff33;">
          <p style="font-size:1.15em;">${data.destacada.resumen}</p>
        </article>
      `;
    }
    if (data.noticias && Array.isArray(data.noticias)) {
      html += data.noticias.map((n, i) => `
        <article class="card news-item${i < 3 ? ' news-amplia' : ''}">
          <span class="badge">${n.fecha}</span>
          <h3>${n.titulo}</h3>
          <img src="${n.imagen}" alt="${n.titulo}" style="max-width:100%;border-radius:8px;margin-bottom:0.5em;">
          <p>${n.resumen}</p>
        </article>
      `).join('');
    }
    cont.innerHTML = html;
  } catch (e) {
    cont.innerHTML = '<p>No se pudieron cargar las novedades de Neon Motors.</p>';
  }
}
document.addEventListener('DOMContentLoaded', cargarNoticias);

// -------- Presupuesto: validación + cálculo --------
const patterns = {
  nombre: /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]{1,15}$/,
  apellidos: /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]{1,40}$/,
  telefono: /^\d{1,9}$/,
  email: /^[\w.-]+@[\w.-]+\.[A-Za-z]{2,}$/
};

function validarCampo(input, pattern) {
  const ok = pattern.test(input.value.trim());
  input.style.borderColor = ok ? 'rgba(0,240,255,.8)' : 'rgba(255,45,90,.8)';
  return ok;
}

function initPresupuesto() {
  const form = document.getElementById('form-presupuesto');
  if (!form) return;

  const nombre = form.querySelector('#nombre');
  const apellidos = form.querySelector('#apellidos');
  const telefono = form.querySelector('#telefono');
  const email = form.querySelector('#email');
  const producto = form.querySelector('#producto');
  const plazo = form.querySelector('#plazo');
  const extras = form.querySelectorAll('input[name="extras"]');
  const condiciones = form.querySelector('#condiciones');
  const totalEl = document.getElementById('total');

  function precioProducto() {
    const opt = producto.options[producto.selectedIndex];
    return Number(opt.dataset.price || 0);
  }

  function descuentoPorPlazo(meses) {
    if (meses >= 24) return 0.12;
    if (meses >= 12) return 0.07;
    if (meses >= 6) return 0.03;
    return 0;
  }

  function precioExtras() {
    let sum = 0;
    extras.forEach(ch => { if (ch.checked) sum += Number(ch.dataset.price) });
    return sum;
  }

  function actualizarTotal() {
    const base = precioProducto();
    const meses = Number(plazo.value || 0);
    const d = descuentoPorPlazo(meses);
    const total = (base + precioExtras()) * (1 - d);
    totalEl.textContent = Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(total);
  }

  [producto, plazo, ...extras].forEach(el => el.addEventListener('input', actualizarTotal));
  actualizarTotal();

  nombre?.addEventListener('input', () => validarCampo(nombre, patterns.nombre));
  apellidos?.addEventListener('input', () => validarCampo(apellidos, patterns.apellidos));
  telefono?.addEventListener('input', () => validarCampo(telefono, patterns.telefono));
  email?.addEventListener('input', () => validarCampo(email, patterns.email));

  function todoValido() {
    return validarCampo(nombre, patterns.nombre) &&
      validarCampo(apellidos, patterns.apellidos) &&
      validarCampo(telefono, patterns.telefono) &&
      validarCampo(email, patterns.email) &&
      condiciones.checked;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!todoValido()) {
      alert('Revisa tus datos y acepta las condiciones antes de enviar la configuración.');
      return;
    }
    alert('¡Configuración enviada! Nuestro equipo de Night City te contactará en breve.');
    form.reset();
    actualizarTotal();
  });
}
document.addEventListener('DOMContentLoaded', initPresupuesto);

// -------- Contacto: mapa con Leaflet --------
function initMapa() {
  const mapDiv = document.getElementById('map');
  if (!mapDiv) return;

  const tienda = { lat: 40.4168, lng: -3.7038 }; // Madrid
  const map = L.map('map', { zoomControl: true }).setView([tienda.lat, tienda.lng], 13);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; OpenStreetMap'
  }).addTo(map);

  const popup = '<b>Neon Motors 2077</b><br>C/ Gran Vía 123, Madrid';
  L.marker([tienda.lat, tienda.lng]).addTo(map).bindPopup(popup).openPopup();
  
    let controlRuta = null;
    const rutaBtn = document.getElementById('ruta-btn');
    if (rutaBtn) {
      rutaBtn.addEventListener('click', function() {
        if (!navigator.geolocation) {
          alert('Tu navegador no soporta geolocalización.');
          return;
        }
        rutaBtn.disabled = true;
        rutaBtn.textContent = 'Calculando ruta...';
        navigator.geolocation.getCurrentPosition(function(pos) {
          const userLatLng = [pos.coords.latitude, pos.coords.longitude];
          if (controlRuta) map.removeControl(controlRuta);
          controlRuta = L.Routing.control({
            waypoints: [
              L.latLng(userLatLng[0], userLatLng[1]),
              L.latLng(tienda.lat, tienda.lng)
            ],
            routeWhileDragging: false,
            show: false,
            addWaypoints: false,
            draggableWaypoints: false,
            createMarker: function(i, wp, nWps) {
              if (i === 0) {
                return L.marker(wp.latLng, {icon: L.icon({iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png', iconSize: [25,41], iconAnchor: [12,41]})}).bindPopup('Tu ubicación');
              } else {
                return L.marker(wp.latLng).bindPopup('Neon Motors 2077');
              }
            }
          }).addTo(map);
          rutaBtn.textContent = 'Ruta calculada';
        }, function() {
          alert('No se pudo obtener tu ubicación.');
          rutaBtn.disabled = false;
          rutaBtn.textContent = 'Calcular ruta desde mi ubicación';
        });
      });
    }
}
document.addEventListener('DOMContentLoaded', initMapa);

// ...código existente...

// -------- Galería: carrusel por vehículo --------
const carousels = {
  "archer-ecl": [
    "../images/ArcherQuartzFront.webp",
    "../images/ArcherQuartzBack.webp",
    "../images/ArcherQuartzInt.webp"
  ],
  "quartz-specter": [
    "../images/QuartzSpecterFront.webp",
    "../images/QuartzSpecterBack.webp",
    "../images/QuartzSpecterInt.webp"
  ],
  "archer-hella": [
    "../images/ArcherHELLAFront.webp",
    "../images/ArcherHELLABack.webp",
    "../images/ArcherHELLAInt.webp"
  ],
  "rayfield-guinevere": [
    "../images/RayfieldGuinevereFront.webp",
    "../images/RayfieldGuinevereBack.webp",
    "../images/RayfieldGuinevereInt.webp"
  ],
  "rayfield-caliburn": [
    "../images/RayfieldCaliburnFront.webp",
    "../images/RayfieldCaliburnBack.webp",
    "../images/RayfieldCaliburnInt.webp"
  ],
  "rayfield-murkmobile": [
    "../images/RayfieldMurkmobileFront.webp",
    "../images/RayfieldMurkmobileBack.webp",
    "../images/RayfieldMurkmobileInt.webp"
  ],
  "villefort-columbus": [
    "../images/VillefortColumbusFront.webp",
    "../images/VillefortColumbusBack.webp",
    "../images/VillefortColumbusInt.webp"
  ],
  "villefort-cortes": [
    "../images/VillefortCortesFront.webp",
    "../images/VillefortCortesBack.webp",
    "../images/VillefortCortesInt.webp"
  ],
  "villefort-alvarado": [
    "../images/VillefortAlvaradoFront.webp",
    "../images/VillefortAlvaradoBack.webp",
    "../images/VillefortAlvaradoInt.webp"
  ],
  "kusanagi": [
    "../images/KusanagiFront.webp",
    "../images/KusanagiBack.webp",
    "../images/KusanagiInt.webp"
  ],
  "brennan-apollo": [
    "../images/BrennanApolloFront.webp",
    "../images/BrennanApolloBack.webp",
    "../images/BrennanApolloInt.webp"
  ],
  "malina-mobile": [
    "../images/MalinaMobileFront.webp",
    "../images/MalinaMobileBack.webp",
    "../images/MalinaMobileInt.webp"
  ]
};

let currentIndexes = {
  "archer-ecl": 0,
  "quartz-specter": 0,
  "archer-hella": 0,
  "rayfield-guinevere": 0,
  "rayfield-caliburn": 0,
  "rayfield-murkmobile": 0,
  "villefort-columbus": 0,
  "villefort-cortes": 0,
  "villefort-alvarado": 0,
  "kusanagi": 0,
  "brennan-apollo": 0,
  "malina-mobile": 0
};

function changeImage(car, step) {
  const imgs = carousels[car];
  if (!imgs) return;
  currentIndexes[car] = (currentIndexes[car] + step + imgs.length) % imgs.length;
  const imgEl = document.getElementById(`${car}-img`);
  if (imgEl) {
    imgEl.src = imgs[currentIndexes[car]];
    imgEl.parentElement.href = imgs[currentIndexes[car]];
  }
}

// -------- basicLightbox: integración --------

function getCurrentIndex(car) {
  return currentIndexes[car] || 0;
}

function openLightbox(imgArray, startIndex = 0) {
  let current = startIndex;

  function getLightboxHtml() {
    return `
      <div class="lightbox-content" style="position:relative;max-width:90vw;max-height:90vh;">
        <button class="lightbox-close" style="position:absolute;top:10px;right:10px;z-index:10;font-size:2rem;background:none;border:none;color:#fff;cursor:pointer;">&times;</button>
        <button class="lightbox-prev" style="position:absolute;top:50%;left:10px;transform:translateY(-50%);z-index:10;font-size:2rem;background:none;border:none;color:#fff;cursor:pointer;">&#8592;</button>
        <img src="${imgArray[current]}" style="display:block;max-width:100%;max-height:80vh;margin:0 auto;border-radius:12px;box-shadow:0 0 24px #00f0ff88;">
        <button class="lightbox-next" style="position:absolute;top:50%;right:10px;transform:translateY(-50%);z-index:10;font-size:2rem;background:none;border:none;color:#fff;cursor:pointer;">&#8594;</button>
      </div>
    `;
  }

  let instance = null;

  function showLightbox() {
    instance = basicLightbox.create(getLightboxHtml(), {
      onShow: (inst) => {
        const content = inst.element();
        const img = content.querySelector('img');
        const prev = content.querySelector('.lightbox-prev');
        const next = content.querySelector('.lightbox-next');
        const close = content.querySelector('.lightbox-close');

        prev.onclick = (e) => {
          e.stopPropagation();
          current = (current - 1 + imgArray.length) % imgArray.length;
          inst.element().querySelector('img').src = imgArray[current];
        };
        next.onclick = (e) => {
          e.stopPropagation();
          current = (current + 1) % imgArray.length;
          inst.element().querySelector('img').src = imgArray[current];
        };
        close.onclick = (e) => {
          e.stopPropagation();
          inst.close();
        };

        // Navegación con teclado
        content.tabIndex = 0;
        content.focus();
        content.onkeydown = (e) => {
          if (e.key === "ArrowLeft") prev.onclick(e);
          if (e.key === "ArrowRight") next.onclick(e);
          if (e.key === "Escape") close.onclick(e);
        };
      }
    });
    instance.show();
  }

  showLightbox();
}

// Carrusel de imágenes en la página principal
// Carrusel de imágenes en la página principal
document.addEventListener('DOMContentLoaded', function () {
  const galleryCars = [
    {
      img: "images/QuartzSpecterFront.webp",
      alt: "Quartz Specter",
      hash: "archer"
    },
    {
      img: "images/RayfieldCaliburnFront.webp",
      alt: "Rayfield Caliburn",
      hash: "rayfield"
    },
    {
      img: "images/VillefortAlvaradoFront.webp",
      alt: "Villefort Alvarado",
      hash: "villefort"
    },
    {
      img: "images/MalinaMobileFront.webp",
      alt: "Malina Mobile",
      hash: "malina"
    }
    // Añade más imágenes y hashes según tus categorías
  ];

  const carousel3d = document.getElementById('gallery-carousel-3d');
  if (!carousel3d) return;

  let current = 0;

  function renderCarousel() {
    carousel3d.innerHTML = `
      <button class="carousel-3d-arrow left" aria-label="Anterior">&#8592;</button>
      <button class="carousel-3d-arrow right" aria-label="Siguiente">&#8594;</button>
    `;

    // Índices circular
    const prev = (current - 1 + galleryCars.length) % galleryCars.length;
    const next = (current + 1) % galleryCars.length;

    // Imagen izquierda
    function createCarouselImg(carIndex, position) {
      const a = document.createElement('a');
      a.href = `views/galeria.html#${galleryCars[carIndex].hash}`;
      a.className = `carousel-3d-link ${position}`;
      const img = document.createElement('img');
      img.src = galleryCars[carIndex].img;
      img.alt = galleryCars[carIndex].alt;
      img.className = `carousel-3d-img ${position}`;
      img.tabIndex = 0;
      a.appendChild(img);
      a.addEventListener('click', (e) => {
        // Permite navegación normal
      });
      return a;
    }

    // Imagen izquierda
    const imgPrev = createCarouselImg(prev, 'left');
    imgPrev.onclick = (e) => {
      e.preventDefault();
      current = prev;
      renderCarousel();
    };

    // Imagen central
    const centerWrapper = document.createElement('div');
    centerWrapper.style.display = 'flex';
    centerWrapper.style.flexDirection = 'column';
    centerWrapper.style.alignItems = 'center';
    const imgCenter = createCarouselImg(current, 'center');
    const labelCenter = document.createElement('div');
    labelCenter.className = 'carousel-3d-label';
    labelCenter.textContent = galleryCars[current].alt;
    centerWrapper.appendChild(imgCenter);
    centerWrapper.appendChild(labelCenter);

    // Imagen derecha
    const imgNext = createCarouselImg(next, 'right');
    imgNext.onclick = (e) => {
      e.preventDefault();
      current = next;
      renderCarousel();
    };

    carousel3d.appendChild(imgPrev);
    carousel3d.appendChild(centerWrapper);
    carousel3d.appendChild(imgNext);

    // Flechas
    carousel3d.querySelector('.carousel-3d-arrow.left').onclick = () => {
      current = prev;
      renderCarousel();
    };
    carousel3d.querySelector('.carousel-3d-arrow.right').onclick = () => {
      current = next;
      renderCarousel();
    };
  }

  // ¡IMPORTANTE! Inicializar y rotar
  renderCarousel();

  setInterval(() => {
    current = (current + 1) % galleryCars.length;
    renderCarousel();
  }, 3000);
});