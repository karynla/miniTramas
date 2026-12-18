const productGrid = document.querySelector("#products");
const template = document.querySelector("#product-card-template");
const modal = document.querySelector("#product-modal");
const modalContent = modal.querySelector(".modal-content");
const bagPanel = document.querySelector("#bag-panel");
const overlay = document.querySelector(".overlay");
const bagItems = bagPanel.querySelector(".bag-items");
const bagCount = document.querySelector(".bag-count");
const bagTotal = bagPanel.querySelector(".bag-total strong");

let products = [];
let bag = [];

const money = (value) => value.toLocaleString("pt-BR", {
  style: "currency",
  currency: "BRL"
});

async function loadProducts() {
  try {
    const response = await fetch("./produtos.json");
    if (!response.ok) throw new Error("Não foi possível carregar o catálogo.");
    products = await response.json();
    renderProducts(products);
  } catch (error) {
    productGrid.innerHTML = `<p>${error.message}</p>`;
  }
}

function renderProducts(items) {
  productGrid.replaceChildren();

  items.forEach((product) => {
    const card = template.content.cloneNode(true);
    const image = card.querySelector(".product-image-button img");
    image.src = product.imagem;
    image.alt = product.nome;
    card.querySelector(".product-category").textContent = product.categoria;
    card.querySelector("h3").textContent = product.nome;
    card.querySelector(".product-price").textContent = money(product.preco);

    card.querySelector(".product-image-button").addEventListener("click", () => openModal(product));
    card.querySelector(".add-button").addEventListener("click", () => addToBag(product));
    productGrid.append(card);
  });
}

function openModal(product) {
  modalContent.innerHTML = `
    <img src="${product.imagem}" alt="${product.nome}">
    <div class="modal-details">
      <p class="eyebrow">${product.categoria}</p>
      <h2>${product.nome}</h2>
      <strong>${money(product.preco)}</strong>
      <p>${product.descricao}</p>
      ${product.observacao ? `<p class="origin">${product.observacao}</p>` : ""}
      <button class="add-button" type="button">Adicionar à sacolinha</button>
    </div>
  `;
  modalContent.querySelector(".add-button").addEventListener("click", () => addToBag(product));
  modal.showModal();
}

function addToBag(product) {
  bag.push(product);
  renderBag();
  bagCount.hidden = false;
  bagCount.textContent = bag.length;
}

function removeFromBag(index) {
  bag.splice(index, 1);
  renderBag();
}

function renderBag() {
  bagItems.replaceChildren();

  bag.forEach((product, index) => {
    const item = document.createElement("article");
    item.className = "bag-item";
    item.innerHTML = `
      <img src="${product.imagem}" alt="">
      <div><h3>${product.nome}</h3><span>${money(product.preco)}</span></div>
      <button class="bag-remove" type="button" aria-label="Remover ${product.nome}">×</button>
    `;
    item.querySelector(".bag-remove").addEventListener("click", () => removeFromBag(index));
    bagItems.append(item);
  });

  const total = bag.reduce((sum, product) => sum + product.preco, 0);
  bagTotal.textContent = money(total);
  bagCount.hidden = bag.length === 0;
  bagCount.textContent = bag.length;
}

function openBag() {
  bagPanel.classList.add("open");
  bagPanel.setAttribute("aria-hidden", "false");
  overlay.hidden = false;
}

function closeBag() {
  bagPanel.classList.remove("open");
  bagPanel.setAttribute("aria-hidden", "true");
  overlay.hidden = true;
}

document.querySelectorAll(".filter").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(".filter.active")?.classList.remove("active");
    button.classList.add("active");
    const filter = button.dataset.filter;
    renderProducts(filter === "todos" ? products : products.filter((product) => product.tipo === filter));
  });
});

document.querySelector(".bag-button").addEventListener("click", openBag);
document.querySelector(".bag-close").addEventListener("click", closeBag);
overlay.addEventListener("click", closeBag);
modal.querySelector(".modal-close").addEventListener("click", () => modal.close());
modal.addEventListener("click", (event) => {
  if (event.target === modal) modal.close();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  });
}

loadProducts();
