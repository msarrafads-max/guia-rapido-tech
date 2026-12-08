(() => {
  const grid = document.getElementById("catalog-grid");
  if (!grid || grid.dataset.paginationInitialized === "true") return;
  grid.dataset.paginationInitialized = "true";

  const cards = Array.from(grid.querySelectorAll(".article-card"));
  const brandButtons = Array.from(document.querySelectorAll(".brand-filter"));
  const search = document.getElementById("catalog-search");
  const empty = document.querySelector(".catalog-empty");
  const pageSize = 12;

  let activeBrand = "all";
  let currentPage = 1;

  const normalize = value => String(value || "")
    .trim()
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const knownBrands = new Set(brandButtons
    .map(button => normalize(button.dataset.brand))
    .filter(brand => brand && brand !== "all" && brand !== "other"));

  // Controles acessíveis; os links dos reviews permanecem no HTML gerado.
  const pagination = document.createElement("nav");
  pagination.className = "catalog-pagination";
  pagination.setAttribute("aria-label", "Navegação entre páginas do catálogo");
  pagination.hidden = true;

  const status = document.createElement("span");
  status.className = "catalog-pagination-status";
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");

  const controls = document.createElement("div");
  controls.className = "catalog-pagination-controls";
  pagination.append(status, controls);
  grid.insertAdjacentElement("afterend", pagination);

  function getFilteredCards() {
    const term = normalize(search?.value || "");

    return cards.filter(card => {
      const brand = normalize(card.querySelector(".eyebrow")?.textContent || "");
      const cardText = normalize(card.textContent || "");
      const brandMatch = activeBrand === "all"
        || (activeBrand === "other" ? !knownBrands.has(brand) : brand === activeBrand);
      const termMatch = !term || cardText.includes(term);
      return brandMatch && termMatch;
    });
  }

  function makeButton(label, targetPage, options = {}) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "catalog-page-button";
    button.textContent = label;
    button.setAttribute("aria-label", options.ariaLabel || ("Ir para a página " + targetPage));

    if (options.current) {
      button.setAttribute("aria-current", "page");
    }
    if (options.disabled) {
      button.disabled = true;
    }

    button.addEventListener("click", () => {
      if (options.disabled || targetPage === currentPage) return;
      currentPage = targetPage;
      apply();
      const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      grid.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    });

    return button;
  }

  function getNumberWindow(totalPages) {
    // Exibe no máximo cinco números consecutivos: duas páginas antes,
    // a página atual e duas depois, ajustando nas extremidades.
    const visibleCount = Math.min(5, totalPages);
    const start = Math.max(1, Math.min(currentPage - 2, totalPages - visibleCount + 1));
    return Array.from({ length: visibleCount }, (_, index) => start + index);
  }

  function renderPagination(totalPages, totalResults) {
    controls.replaceChildren();
    pagination.hidden = totalResults <= pageSize;

    if (pagination.hidden) {
      status.textContent = "";
      return;
    }

    status.textContent = "Página " + currentPage + " de " + totalPages + " · " + totalResults + " reviews";

    controls.append(makeButton("« Primeira", 1, {
      ariaLabel: "Ir para a primeira página",
      disabled: currentPage === 1
    }));
    controls.append(makeButton("‹ Anterior", currentPage - 1, {
      ariaLabel: "Página anterior",
      disabled: currentPage === 1
    }));

    const numberWindow = getNumberWindow(totalPages);
    numberWindow.forEach(page => {
      controls.append(makeButton(String(page), page, {
        current: page === currentPage,
        ariaLabel: "Página " + page
      }));
    });

    controls.append(makeButton("Próxima ›", currentPage + 1, {
      ariaLabel: "Próxima página",
      disabled: currentPage === totalPages
    }));
    controls.append(makeButton("Última »", totalPages, {
      ariaLabel: "Ir para a última página",
      disabled: currentPage === totalPages
    }));
  }

  function apply() {
    const filteredCards = getFilteredCards();
    const totalPages = Math.max(1, Math.ceil(filteredCards.length / pageSize));
    currentPage = Math.min(Math.max(currentPage, 1), totalPages);

    const firstVisibleIndex = (currentPage - 1) * pageSize;
    const visibleCards = new Set(filteredCards.slice(firstVisibleIndex, firstVisibleIndex + pageSize));

    cards.forEach(card => {
      const visible = visibleCards.has(card);
      card.hidden = !visible;
      card.setAttribute("aria-hidden", visible ? "false" : "true");
    });

    if (empty) empty.hidden = filteredCards.length > 0;
    renderPagination(totalPages, filteredCards.length);
  }

  brandButtons.forEach(button => button.addEventListener("click", () => {
    activeBrand = normalize(button.dataset.brand || "all");
    brandButtons.forEach(item => item.classList.toggle("is-active", item === button));
    currentPage = 1;
    apply();
  }));

  search?.addEventListener("input", () => {
    currentPage = 1;
    apply();
  });

  grid.style.scrollMarginTop = "110px";
  apply();
})();
