const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const pages = {
  "index.html": "Inicio",
  "adopciones.html": "Adopciones",
  "tienda.html": "Tienda solidaria",
  "voluntariado.html": "Voluntariado",
  "calendario.html": "Agenda",
  "contacto.html": "Contacto"
};

function currentPage() {
  const file = location.pathname.split("/").pop() || "index.html";
  return pages[file] ? file : "index.html";
}

function initNavigation() {
  const page = currentPage();
  document.title = `${pages[page]} | Refugio Huellitas`;
  $$("[data-nav]").forEach((link) => {
    const href = link.getAttribute("href");
    link.classList.toggle("active", href === page);
    if (href === page) link.setAttribute("aria-current", "page");
  });

  const toggle = $(".nav-toggle");
  const links = $(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }
}

function initTheme() {
  const stored = localStorage.getItem("huellitas-theme");
  const prefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = stored || (prefersDark ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
  const button = $(".theme-toggle");
  if (!button) return;
  button.textContent = theme === "dark" ? "☀" : "☾";
  button.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("huellitas-theme", next);
    button.textContent = next === "dark" ? "☀" : "☾";
  });
}

function initReveal() {
  const items = $$("[data-reveal]");
  if (!items.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.16 });
  items.forEach((item) => observer.observe(item));
}

function initSlider() {
  const slides = $$(".slide");
  if (!slides.length) return;
  let index = 0;
  const show = (next) => {
    slides[index].classList.remove("active");
    index = (next + slides.length) % slides.length;
    slides[index].classList.add("active");
  };
  $("[data-slider-next]")?.addEventListener("click", () => show(index + 1));
  $("[data-slider-prev]")?.addEventListener("click", () => show(index - 1));
  setInterval(() => show(index + 1), 5200);
}

function initFilters() {
  const buttons = $$("[data-filter]");
  const cards = $$("[data-category]");
  if (!buttons.length) return;
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      buttons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      cards.forEach((card) => {
        card.hidden = filter !== "all" && card.dataset.category !== filter;
      });
    });
  });
}

const cartKey = "huellitas-cart";

function getCart() {
  return JSON.parse(localStorage.getItem(cartKey) || "[]");
}

function saveCart(cart) {
  localStorage.setItem(cartKey, JSON.stringify(cart));
}

function money(value) {
  return `Bs ${value.toFixed(2)}`;
}

function renderCart() {
  const cart = getCart();
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  $$("[data-cart-count]").forEach((item) => item.textContent = count);
  const list = $(".cart-items");
  const total = $("[data-cart-total]");
  if (!list || !total) return;
  list.innerHTML = cart.length ? "" : "<p>Tu carrito solidario está vacío.</p>";
  cart.forEach((item) => {
    const row = document.createElement("article");
    row.className = "cart-item";
    row.innerHTML = `
      <img src="${item.image}" alt="">
      <div>
        <strong>${item.name}</strong>
        <p>${money(item.price)}</p>
        <div class="qty" aria-label="Cantidad">
          <button type="button" data-dec="${item.id}" aria-label="Restar">-</button>
          <span>${item.qty}</span>
          <button type="button" data-inc="${item.id}" aria-label="Sumar">+</button>
          <button class="cart-remove" type="button" data-remove="${item.id}" aria-label="Quitar">×</button>
        </div>
      </div>
    `;
    list.appendChild(row);
  });
  total.textContent = money(cart.reduce((sum, item) => sum + item.price * item.qty, 0));
}

function initCart() {
  renderCart();
  $$("[data-add-cart]").forEach((button) => {
    button.addEventListener("click", () => {
      const product = button.closest("[data-product]");
      const item = {
        id: product.dataset.product,
        name: product.dataset.name,
        price: Number(product.dataset.price),
        image: product.dataset.image,
        qty: 1
      };
      const cart = getCart();
      const existing = cart.find((entry) => entry.id === item.id);
      if (existing) existing.qty += 1;
      else cart.push(item);
      saveCart(cart);
      renderCart();
      $(".cart-drawer")?.classList.add("open");
    });
  });

  $("[data-open-cart]")?.addEventListener("click", () => $(".cart-drawer")?.classList.add("open"));
  $("[data-close-cart]")?.addEventListener("click", () => $(".cart-drawer")?.classList.remove("open"));
  document.addEventListener("click", (event) => {
    const cart = getCart();
    const inc = event.target.closest("[data-inc]");
    const dec = event.target.closest("[data-dec]");
    const remove = event.target.closest("[data-remove]");
    if (!inc && !dec && !remove) return;
    const id = (inc || dec || remove).dataset.inc || (inc || dec || remove).dataset.dec || (inc || dec || remove).dataset.remove;
    const item = cart.find((entry) => entry.id === id);
    if (inc && item) item.qty += 1;
    if (dec && item) item.qty -= 1;
    const next = remove ? cart.filter((entry) => entry.id !== id) : cart.filter((entry) => entry.qty > 0);
    saveCart(next);
    renderCart();
  });
}

function validateField(field) {
  const input = field.querySelector("input, textarea, select");
  const error = field.querySelector(".error");
  if (!input || !error) return true;
  let message = "";
  if (input.validity.valueMissing) message = "Este campo es obligatorio.";
  else if (input.validity.typeMismatch) message = "Ingresa un dato válido.";
  else if (input.validity.tooShort) message = `Mínimo ${input.minLength} caracteres.`;
  error.textContent = message;
  input.setAttribute("aria-invalid", String(Boolean(message)));
  return !message;
}

function initForms() {
  $$("form[data-validate]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const ok = $$(".field", form).map(validateField).every(Boolean);
      const result = form.querySelector("[data-result]");
      if (!ok || !result) return;
      result.className = "success";
      result.textContent = "Mensaje recibido. Te contactaremos muy pronto.";
      form.reset();
    });
  });
}

function initPreview() {
  const input = $("[data-image-input]");
  const preview = $("[data-image-preview]");
  if (!input || !preview) return;
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      preview.innerHTML = "<p>Selecciona una imagen válida.</p>";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      preview.innerHTML = `<img src="${reader.result}" alt="Preview de la imagen seleccionada">`;
    };
    reader.readAsDataURL(file);
  });
}

function initEvents() {
  const form = $("[data-event-form]");
  const list = $("[data-event-list]");
  if (!form || !list) return;
  const key = "huellitas-events";
  const defaultEvents = [
    { date: "2026-06-20", title: "Jornada de adopción", place: "Plaza central" },
    { date: "2026-06-27", title: "Feria solidaria", place: "Refugio Huellitas" }
  ];
  const load = () => JSON.parse(localStorage.getItem(key) || JSON.stringify(defaultEvents));
  const save = (events) => localStorage.setItem(key, JSON.stringify(events));
  const render = () => {
    list.innerHTML = "";
    load().sort((a, b) => a.date.localeCompare(b.date)).forEach((event, index) => {
      const article = document.createElement("article");
      article.className = "event-item";
      article.innerHTML = `<strong>${event.date} · ${event.title}</strong><p>${event.place}</p><button class="ghost" type="button" data-delete-event="${index}">Eliminar</button>`;
      list.appendChild(article);
    });
  };
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const events = load();
    events.push({ date: data.get("date"), title: data.get("title"), place: data.get("place") });
    save(events);
    render();
    form.reset();
  });
  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete-event]");
    if (!button) return;
    const events = load();
    events.splice(Number(button.dataset.deleteEvent), 1);
    save(events);
    render();
  });
  render();
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}

initNavigation();
initTheme();
initReveal();
initSlider();
initFilters();
initCart();
initForms();
initPreview();
initEvents();
