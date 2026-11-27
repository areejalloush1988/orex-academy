(() => {
  const design = new URLSearchParams(location.search).get("design");
  const nav = document.getElementById("design-switch");
  const activeLink = Array.from(nav.querySelectorAll("a[data-design]")).find(link => link.dataset.design === design);
  if (!activeLink) return;

  nav.hidden = false;
  activeLink.setAttribute("aria-current", "page");

  const templateId = { "2": "home-workshop", "3": "home-journal" }[design];
  if (!templateId) return;
  const home = document.getElementById("home");
  const template = document.getElementById(templateId);
  home.replaceChildren(template.content.cloneNode(true));

  const exercise = home.querySelector(".risk-exercise");
  if (!exercise) return;
  const balance = Number(exercise.dataset.balance);
  const amount = document.getElementById("risk-amount");
  function showBudget() {
    const selected = exercise.querySelector('input[name="risk-rate"]:checked');
    amount.textContent = String(balance * Number(selected.value) / 100);
  }
  exercise.addEventListener("change", showBudget);
  window.addEventListener("pageshow", showBudget);
})();
