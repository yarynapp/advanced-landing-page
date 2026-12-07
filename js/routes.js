(() => {
  const grid = document.querySelector("#route-list");
  const carousel = document.querySelector("#route-swiper");
  const emptyState = document.querySelector("#route-empty");
  const sliderControls = document.querySelector("#route-slider-controls");
  const search = document.querySelector("#route-search");
  const numberFilter = document.querySelector("#route-number");
  const difficultyFilter = document.querySelector("#route-difficulty");
  const summary = document.querySelector("#route-summary");
  const status = document.querySelector("#routes-status");
  const retryButton = document.querySelector("#routes-retry");
  const dialog = document.querySelector("#route-modal");
  const closeDialogButton = document.querySelector("#route-modal-close");

  if (!grid || !carousel || !emptyState || !sliderControls || !search || !numberFilter || !difficultyFilter || !summary || !status || !retryButton || !dialog || !closeDialogButton) return;

  const difficulties = new Set(["легкий", "середній", "високий"]);
  const officialSourceUrl = "https://hsc.gov.ua/index/poslugi/vidacha-posvidchennya-vodiya/marshruti/m-lviv-vul-d-apostola-11-tsts-mvs-4641/";
  const officialImagePattern = /^https:\/\/hsc\.gov\.ua\/wp-content\/uploads\/2025\/12\/4641_(?:[1-9]|1[0-6])\.jpg$/;
  let routes = [];
  let lastFocusedElement = null;
  let swiper = null;

  if (typeof window.Swiper === "function") {
    try {
      swiper = new window.Swiper(carousel, {
        slidesPerView: 1,
        spaceBetween: 18,
        watchOverflow: true,
        navigation: {
          nextEl: ".route-swiper-button-next",
          prevEl: ".route-swiper-button-prev",
        },
        pagination: {
          el: ".route-swiper-pagination",
          clickable: true,
          dynamicBullets: true,
          dynamicMainBullets: 5,
        },
        breakpoints: {
          681: { slidesPerView: 2 },
          901: { slidesPerView: 3 },
        },
        a11y: {
          prevSlideMessage: "Попередній маршрут",
          nextSlideMessage: "Наступний маршрут",
          paginationBulletMessage: "Перейти до слайда {{index}}",
        },
      });
    } catch (error) {
      console.error("Не вдалося ініціалізувати слайдер маршрутів GetDrive.", error);
    }
  } else {
    console.error("Не вдалося завантажити бібліотеку Swiper для каталогу маршрутів.");
  }

  function isRoute(route) {
    return route
      && typeof route.name === "string"
      && route.name.trim()
      && Number.isInteger(route.number)
      && route.number >= 1
      && route.number <= 16
      && typeof route.district === "string"
      && difficulties.has(route.difficulty)
      && typeof route.difficultyNote === "string"
      && typeof route.description === "string"
      && typeof route.complexIntersections === "string"
      && Array.isArray(route.roadSigns)
      && route.roadSigns.every((sign) => typeof sign === "string")
      && typeof route.roadSignsNote === "string"
      && Array.isArray(route.segments)
      && route.segments.every((segment) => typeof segment === "string")
      && typeof route.image === "string"
      && officialImagePattern.test(route.image)
      && route.sourceUrl === officialSourceUrl;
  }

  function normalize(value) {
    return value.normalize("NFC").toLocaleLowerCase("uk");
  }

  function formatDifficulty(difficulty) {
    return difficulty.charAt(0).toLocaleUpperCase("uk") + difficulty.slice(1);
  }

  function makeTag(text) {
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = text;
    return tag;
  }

  function openRouteDialog(route, opener) {
    lastFocusedElement = opener;
    document.querySelector("#route-modal-title").textContent = route.name;
    document.querySelector("#route-modal-meta").textContent = `${route.district} · Складність: ${formatDifficulty(route.difficulty)}`;
    document.querySelector("#route-modal-difficulty-note").textContent = route.difficultyNote;
    document.querySelector("#route-modal-description").textContent = route.description;
    document.querySelector("#route-modal-intersections").textContent = route.complexIntersections;

    const signList = document.querySelector("#route-modal-signs");
    signList.replaceChildren();
    const signs = route.roadSigns.length ? route.roadSigns : [route.roadSignsNote];
    signs.forEach((sign) => {
      const item = document.createElement("li");
      item.textContent = sign;
      signList.append(item);
    });

    const image = document.querySelector("#route-modal-image");
    image.src = route.image;
    image.alt = `Офіційна схема маршруту №${route.number}: ${route.name}`;
    document.querySelector("#route-modal-tracker").href = `tracker.html?route=${route.number}`;
    document.querySelector("#route-modal-source").href = route.sourceUrl;
    dialog.showModal();
  }

  function createCard(route) {
    const slide = document.createElement("div");
    slide.className = "swiper-slide";
    slide.setAttribute("role", "listitem");

    const article = document.createElement("article");
    article.className = "route-card";

    const figure = document.createElement("figure");
    figure.className = "route-illustration";
    const image = document.createElement("img");
    image.src = route.image;
    image.alt = `Офіційна схема маршруту №${route.number}: ${route.name}`;
    image.loading = "lazy";
    figure.append(image);

    const content = document.createElement("div");
    content.className = "route-card-content";
    const meta = document.createElement("div");
    meta.className = "route-card-meta";
    const routeNumber = document.createElement("span");
    routeNumber.textContent = `Маршрут №${route.number}`;
    const difficulty = document.createElement("span");
    difficulty.textContent = formatDifficulty(route.difficulty);
    meta.append(routeNumber, difficulty);

    const district = document.createElement("p");
    district.className = "route-district";
    district.textContent = route.district;
    const heading = document.createElement("h2");
    heading.textContent = route.name;
    const description = document.createElement("p");
    description.className = "route-description";
    description.textContent = route.description;

    const tags = document.createElement("div");
    tags.className = "route-tags";
    route.segments.forEach((segment) => tags.append(makeTag(segment)));

    const actions = document.createElement("div");
    actions.className = "route-card-actions";
    const detailsButton = document.createElement("button");
    detailsButton.type = "button";
    detailsButton.className = "button-secondary";
    detailsButton.textContent = "Деталі та схема";
    detailsButton.setAttribute("aria-label", `Деталі маршруту №${route.number}: ${route.name}`);
    detailsButton.addEventListener("click", () => openRouteDialog(route, detailsButton));

    const trackerLink = document.createElement("a");
    trackerLink.className = "button-primary";
    trackerLink.href = `tracker.html?route=${route.number}`;
    trackerLink.textContent = "Обрати";
    actions.append(detailsButton, trackerLink);

    content.append(meta, district, heading, description, tags, actions);
    article.append(figure, content);
    slide.append(article);
    return slide;
  }

  function render() {
    const query = normalize(search.value.trim());
    const filtered = routes.filter((route) => {
      return (!query || normalize(route.name).includes(query))
        && (!numberFilter.value || String(route.number) === numberFilter.value)
        && (!difficultyFilter.value || route.difficulty === difficultyFilter.value);
    });

    summary.textContent = `Знайдено маршрутів: ${filtered.length} із ${routes.length}`;
    grid.replaceChildren();
    emptyState.hidden = filtered.length > 0;
    carousel.hidden = filtered.length === 0;
    sliderControls.hidden = !swiper || filtered.length <= 1;
    if (!filtered.length) {
      emptyState.textContent = "За цими параметрами маршрутів не знайдено. Спробуйте змінити фільтри.";
      swiper?.update();
      return;
    }

    const fragment = document.createDocumentFragment();
    filtered.forEach((route) => fragment.append(createCard(route)));
    grid.append(fragment);
    swiper?.update();
    swiper?.slideTo(0, 0, false);
  }

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  }

  async function loadRoutes() {
    setStatus("Завантажую офіційні схеми маршрутів…");
    retryButton.hidden = true;
    grid.replaceChildren();
    carousel.hidden = true;
    emptyState.hidden = true;
    sliderControls.hidden = true;

    try {
      const response = await fetch("data.json");
      if (!response.ok) {
        throw new Error(`Не вдалося завантажити data.json (HTTP ${response.status}).`);
      }

      const data = await response.json();
      if (!Array.isArray(data) || data.length !== 16 || !data.every(isRoute)) {
        throw new TypeError("Файл data.json повинен містити шістнадцять маршрутів коректного формату.");
      }

      routes = data;
      render();
      setStatus(
        swiper
          ? "Схеми маршрутів завантажено."
          : "Маршрути завантажено, але Swiper недоступний; показано всі картки списком.",
        !swiper,
      );
    } catch (error) {
      console.error("Не вдалося завантажити каталог GetDrive.", error);
      routes = [];
      summary.textContent = "";
      grid.replaceChildren();
      carousel.hidden = true;
      emptyState.hidden = true;
      sliderControls.hidden = true;
      setStatus("Не вдалося завантажити маршрути. Перевірте підключення та повторіть спробу.", true);
      retryButton.hidden = false;
    }
  }

  [search, numberFilter, difficultyFilter].forEach((control) => {
    control.addEventListener("input", render);
    control.addEventListener("change", render);
  });
  retryButton.addEventListener("click", loadRoutes);
  closeDialogButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    lastFocusedElement?.focus();
    lastFocusedElement = null;
  });

  loadRoutes();
})();
