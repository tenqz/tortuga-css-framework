const root = document.querySelector(".coastbook");
const theme = document.querySelector("#theme");
const direction = document.querySelector("#direction");
const form = document.querySelector("#observation");
const species = document.querySelector("#species");
const station = document.querySelector("#station");
const quantity = document.querySelector("#quantity");
const records = document.querySelector("#records");
const status = document.querySelector("#status");

theme.addEventListener("change", () => { root.dataset.tgTheme = theme.value; });
direction.addEventListener("click", () => {
  const rtl = document.documentElement.dir !== "rtl";
  document.documentElement.dir = rtl ? "rtl" : "ltr";
  direction.setAttribute("aria-pressed", String(rtl));
});

species.addEventListener("input", () => { species.setCustomValidity(""); });
form.addEventListener("submit", event => {
  event.preventDefault();
  const name = species.value.trim();
  if (!name) {
    species.setCustomValidity("Enter the species name.");
    species.reportValidity();
    return;
  }
  const count = quantity.valueAsNumber;
  const stationName = station.selectedOptions[0].textContent;
  const row = records.insertRow(0);
  const heading = document.createElement("th");
  heading.scope = "row";
  heading.textContent = name;
  row.append(heading);
  row.insertCell().textContent = stationName;
  const countCell = row.insertCell();
  countCell.className = "number";
  countCell.textContent = String(count);

  const stationCount = root.querySelector('[data-count="' + station.value + '"]');
  stationCount.textContent = String(Number(stationCount.textContent) + count);
  root.querySelector('.distribution [data-station="' + station.value + '"]').style.flexGrow = stationCount.textContent;
  const total = document.querySelector("#total");
  total.textContent = String(Number(total.textContent) + count);
  document.querySelector("#entries").textContent = records.rows.length + " entries";
  status.classList.add("tg-alert");
  status.querySelector("bdi").textContent = "Added " + name + " to " + stationName + ".";
  species.value = "";
  quantity.value = "1";
  species.focus();
});
