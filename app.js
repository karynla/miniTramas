const productGrid = document.querySelector("#products");
const bagItems = document.querySelector("#bag-items");
const bagCount = document.querySelector("#bag-count");
const bagTotal = document.querySelector("#bag-total");

let products = [];
let bag = [];

async function loadProducts() {
  try {
    const response = await fetch("./produtos.json");
    if (!response.ok) throw new Error("Não foi possível carregar o catálogo.");
    products = await response.json();
    renderProducts(products);
  } catch (error) {
    productGrid.innerHTML = `<div class="col-12"><p>${error.message}</p></div>`;
  }
}

function renderProducts(items) {
  productGrid.replaceChildren();

  items.forEach((product) => {
    const column = document.createElement("div");
    column.className = "col-6 col-md-4 col-lg-3";
    column.innerHTML = `
      <article class="product-card h-100">
        <button class="product-image-button" type="button" aria-label="Ver detalhes de ${product.nome}">
          <img src="${product.imagem}" alt="${product.nome}" />
        </button>
        <div class="product-info">
          <div>
            <p class="product-category">${product.categoria}</p>
            <h3>${product.nome}</h3>
          </div>
          <span class="availability">${availabilityLabel(product)}</span>
        </div>
        <button class="add-button" type="button">Adicionar</button>
      </article>
    `;

    column.querySelector(".product-image-button").addEventListener("click", () => openModal(product));
    column.querySelector(".add-button").addEventListener("click", () => addToBag(product));
    productGrid.append(column);
  });
}

function availabilityLabel(product) {
  return product.disponibilidade === "pronta-entrega" ? "Pronta entrega" : "Sob encomenda";
}

function openModal(product) {
  const modalContent = document.querySelector("#product-modal-content");
  modalContent.innerHTML = `
    <div class="row g-0">
      <div class="col-md-6">
        <img class="modal-product-image" src="${product.imagem}" alt="${product.nome}" />
      </div>
      <div class="col-md-6 modal-details">
        <p class="eyebrow">${product.categoria}</p>
        <h2 id="productModalTitle">${product.nome}</h2>
        <p class="availability">${availabilityLabel(product)}</p>
        <p>${product.descricao}</p>
        ${product.material ? `<p><strong>Material:</strong> ${product.material}</p>` : ""}
        ${product.cuidados ? `<p><strong>Cuidados:</strong> ${product.cuidados}</p>` : ""}
        ${product.observacao ? `<p class="origin">${product.observacao}</p>` : ""}
        <button class="add-button" type="button">Adicionar à sacolinha</button>
      </div>
    </div>
  `;
  modalContent.querySelector(".add-button").addEventListener("click", () => addToBag(product));

  if (window.bootstrap) {
    bootstrap.Modal.getOrCreateInstance(document.querySelector("#productModal")).show();
  }
}

function addToBag(product) {
  bag.push(product);
  renderBag();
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
      <img src="${product.imagem}" alt="" />
      <div>
        <h3>${product.nome}</h3>
        <span>${availabilityLabel(product)}</span>
      </div>
      <button class="bag-remove" type="button" aria-label="Remover ${product.nome}">×</button>
    `;
    item.querySelector(".bag-remove").addEventListener("click", () => removeFromBag(index));
    bagItems.append(item);
  });

  bagCount.textContent = bag.length;
  bagTotal.textContent = `${bag.length} ${bag.length === 1 ? "item" : "itens"}`;
}

document.querySelectorAll(".filter").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(".filter.active")?.classList.remove("active");
    button.classList.add("active");
    const filter = button.dataset.filter;
    renderProducts(
      filter === "todos"
        ? products
        : products.filter((product) =>
            product.disponibilidade === filter || product.categoria === filter
          )
    );
  });
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  });
}

loadProducts();
