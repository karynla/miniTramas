// Mantém a sacolinha entre visitas sem guardar cópias antigas dos produtos.
const STORAGE_KEY = "mini-tramas-sacolinha";
const productGrid = document.querySelector("#products");
const bagItems = document.querySelector("#bag-items");
const bagCount = document.querySelector("#bag-count");
const bagTotal = document.querySelector("#bag-total");
const filterButtons = document.querySelectorAll(".filter");

let products = [];
let bag = [];

// Cria elementos com texto seguro, sem interpolar conteúdo do catálogo em HTML.
function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

// Carrega os dados do catálogo e recupera a sacolinha salva.
async function loadProducts() {
  try {
    const response = await fetch("./produtos.json");
    if (!response.ok) throw new Error(`Falha HTTP ${response.status}`);

    const catalog = await response.json();
    if (!Array.isArray(catalog)) throw new Error("Formato de catálogo inválido");

    products = catalog.filter((product) => product && product.id != null && product.nome);
    restoreBag();
    renderProducts(products);
    renderBag();
  } catch (error) {
    console.error("Não foi possível carregar produtos.json:", error);
    productGrid.replaceChildren(
      makeElement("p", "catalog-message", "Não foi possível carregar os amigurumis. Tente novamente.")
    );
  }
}

// Desenha os cards usando exclusivamente as imagens definidas no catálogo.
function renderProducts(items) {
  productGrid.replaceChildren();

  if (items.length === 0) {
    productGrid.append(makeElement("p", "catalog-message", "Nenhum amigurumi encontrado."));
    return;
  }

  items.forEach((product) => {
    const card = makeElement("article", "product-card");
    const imageButton = makeElement("button", "product-image-button");
    const image = makeElement("img");
    imageButton.type = "button";
    imageButton.setAttribute("aria-label", `Ver ${product.nome}`);
    image.src = product.imagem;
    image.alt = product.nome;
    imageButton.append(image);
    imageButton.addEventListener("click", () => openProductModal(product));

    const info = makeElement("div", "product-info");
    const nameGroup = document.createElement("div");
    nameGroup.append(
      makeElement("p", "product-category", categoryLabel(product.categoria)),
      makeElement("h3", "", product.nome)
    );
    info.append(nameGroup, makeElement("span", "availability", availabilityLabel(product)));

    const addButton = makeElement("button", "add-button", "Adicionar");
    addButton.type = "button";
    addButton.addEventListener("click", () => addToBag(product));

    card.append(imageButton, info, addButton);
    productGrid.append(card);
  });
}

// Apresenta os valores internos do catálogo com os rótulos da loja.
function categoryLabel(category = "") {
  if (category === "colecionaveis") return "Colecionáveis";
  if (category === "chaveiros") return "Chaveiros";
  return category.replaceAll("-", " ");
}

function availabilityLabel(product) {
  return product.disponibilidade === "pronta-entrega" ? "Pronta entrega" : "Sob encomenda";
}

// Abre os detalhes; a observação aparece apenas no fim e somente quando preenchida.
function openProductModal(product) {
  const modalContent = document.querySelector("#product-modal-content");
  const row = makeElement("div", "row g-0");
  const imageColumn = makeElement("div", "col-md-6");
  const image = makeElement("img", "modal-product-image");
  image.src = product.imagem;
  image.alt = product.nome;
  imageColumn.append(image);

  const details = makeElement("div", "col-md-6 modal-details");
  const title = makeElement("h2", "", product.nome);
  title.id = "productModalTitle";
  details.append(
    makeElement("p", "product-category", categoryLabel(product.categoria)),
    title,
    makeElement("p", "availability", availabilityLabel(product))
  );

  if (product.descricao) details.append(makeElement("p", "", product.descricao));
  if (product.material) details.append(makeDetail("Material", product.material));
  if (product.cuidados) details.append(makeDetail("Cuidados", product.cuidados));

  const addButton = makeElement("button", "add-button", "Adicionar à sacolinha");
  addButton.type = "button";
  addButton.addEventListener("click", () => addToBag(product));
  details.append(addButton);

  if (product.observacao) {
    details.append(makeElement("p", "origin", product.observacao));
  }

  row.append(imageColumn, details);
  modalContent.replaceChildren(row);

  if (window.bootstrap) {
    window.bootstrap.Modal.getOrCreateInstance(document.querySelector("#productModal")).show();
  }
}

// Monta um campo de detalhe preservando o texto do arquivo JSON.
function makeDetail(label, value) {
  const line = document.createElement("p");
  const strong = makeElement("strong", "", `${label}: `);
  line.append(strong, document.createTextNode(value));
  return line;
}

// Adiciona e persiste uma unidade do produto selecionado.
function addToBag(product) {
  bag.push(product);
  renderBag();
  persistBag();
}

// Remove a unidade escolhida e salva a sacolinha atualizada.
function removeFromBag(index) {
  bag.splice(index, 1);
  renderBag();
  persistBag();
}

// Atualiza os itens, o contador do header e o total da sacolinha.
function renderBag() {
  bagItems.replaceChildren();

  bag.forEach((product, index) => {
    const item = makeElement("article", "bag-item");
    const image = makeElement("img");
    image.src = product.imagem;
    image.alt = "";

    const details = document.createElement("div");
    details.append(
      makeElement("h3", "", product.nome),
      makeElement("span", "", availabilityLabel(product))
    );

    const removeButton = makeElement("button", "bag-remove", "×");
    removeButton.type = "button";
    removeButton.setAttribute("aria-label", `Remover ${product.nome}`);
    removeButton.addEventListener("click", () => removeFromBag(index));
    item.append(image, details, removeButton);
    bagItems.append(item);
  });

  bagCount.textContent = bag.length;
  bagTotal.textContent = `${bag.length} ${bag.length === 1 ? "item" : "itens"}`;
}

// Grava somente os IDs para restaurar os dados atuais do catálogo depois.
function persistBag() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bag.map((product) => product.id)));
  } catch (error) {
    console.warn("Não foi possível salvar a sacolinha:", error);
  }
}

// Reconstrói a sacolinha com os produtos que ainda existem no catálogo.
function restoreBag() {
  try {
    const savedIds = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(savedIds)) throw new Error("Formato de sacolinha inválido");

    bag = savedIds
      .map((id) => products.find((product) => product.id === id))
      .filter(Boolean);
  } catch (error) {
    console.warn("Não foi possível recuperar a sacolinha:", error);
    bag = [];
  }
}

// Filtra a vitrine por disponibilidade ou categoria.
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(".filter.active")?.classList.remove("active");
    button.classList.add("active");

    const filter = button.dataset.filter;
    const filtered = filter === "todos"
      ? products
      : products.filter((product) =>
          product.disponibilidade === filter || product.categoria === filter
        );
    renderProducts(filtered);
  });
});

// Ativa o modo offline apenas nos navegadores que oferecem service worker.
if (navigator.serviceWorker) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch((error) => {
      console.warn("Não foi possível registrar o service worker:", error);
    });
  });
}

loadProducts();
