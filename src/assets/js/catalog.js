(() => {
  const grid = document.getElementById("catalog-grid");
  if (!grid) return;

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

  // Mantém todos os cards no HTML; a paginação só controla sua exibição no navegador.
  const pagination = document.createElement("nav");
  pagination.className = "catalog-pagination";
  pagination.setAttribute("aria-label", "Paginação do catálogo");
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
      const text = normalize(card.textContent || "");
      const brandMatch = activeBrand === "all"
        || (activeBrand === "other" ? !knownBrands.has(brand) : brand === activeBrand);
      const termMatch = !term || text.includes(term);
      return brandMatch && termMatch;
    });
  }

  function getPageItems(totalPages, page) {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    if (page <= 4) return [1, 2, 3, 4, 5, "ellipsis", totalPages];
    if (page >= totalPages - 3) {
      return [1, "ellipsis", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, "ellipsis", page - 1, page, page + 1, "ellipsis", totalPages];
  }

  function makePageButton(label, page, options = {}) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "catalog-page-button";
    button.textContent = label;
    button.setAttribute("aria-label", options.ariaLabel || ("Página " + page));
    if (page === currentPage && !options.disabled) button.setAttribute("aria-current", "page");
    if (options.disabled) button.disabled = true;
    button.addEventListener("click", () => {
      if (page === currentPage || page < 1) return;
      currentPage = page;
      apply();
      const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      grid.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    });
    return button;
  }

  function renderPagination(totalPages, totalResults) {
    controls.replaceChildren();
    pagination.hidden = totalResults <= pageSize;

    if (pagination.hidden) {
      status.textContent = "";
      return;
    }

    status.textContent = "Página " + currentPage + " de " + totalPages + " · " + totalResults + " reviews";
    controls.append(makePageButton("Anterior", currentPage - 1, {
      ariaLabel: "Página anterior",
      disabled: currentPage === 1
    }));

    getPageItems(totalPages, currentPage).forEach(item => {
      if (item === "ellipsis") {
        const ellipsis = document.createElement("span");
        ellipsis.className = "catalog-page-ellipsis";
        ellipsis.setAttribute("aria-hidden", "true");
        ellipsis.textContent = "…";
        controls.append(ellipsis);
      } else {
        controls.append(makePageButton(String(item), item));
      }
    });

    controls.append(makePageButton("Próxima", currentPage + 1, {
      ariaLabel: "Próxima página",
      disabled: currentPage === totalPages
    }));
  }

  function apply() {
    const filteredCards = getFilteredCards();
    const totalPages = Math.max(1, Math.ceil(filteredCards.length / pageSize));
    currentPage = Math.min(Math.max(currentPage, 1), totalPages);

    const start = (currentPage - 1) * pageSize;
    const visibleCards = new Set(filteredCards.slice(start, start + pageSize));
    cards.forEach(card => {
      card.hidden = !visibleCards.has(card);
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

  // Evita deixar o grid escondido abaixo do cabeçalho fixo ao trocar de página.
  grid.style.scrollMarginTop = "110px";
  apply();
})();
