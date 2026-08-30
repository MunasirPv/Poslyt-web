(() => {
  const input = document.querySelector("[data-resource-search]");
  const cards = [...document.querySelectorAll("[data-resource-card]")];
  const status = document.querySelector("[data-resource-status]");
  if (!(input instanceof HTMLInputElement) || !cards.length) return;

  const filterResources = () => {
    const query = input.value.trim().toLowerCase();
    let visible = 0;
    cards.forEach((card) => {
      const matches = !query || String(card.textContent || "").toLowerCase().includes(query);
      card.hidden = !matches;
      if (matches) visible += 1;
    });
    if (status) status.textContent = `${visible} ${visible === 1 ? "guide" : "guides"} shown`;
  };

  input.addEventListener("input", filterResources);
  filterResources();
})();
