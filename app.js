// Guarda a sacolinha como uma lista de identificadores para usar sempre os dados atuais do catálogo.
const STORAGE_KEY = "mini-tramas-sacolinha";
const productGrid = document.querySelector("#products");
const bagItems = document.querySelector("#bag-items");
const bagCount = document.querySelector("#bag-count");
const bagTotal = document.querySelector("#bag-total");
const filterButtons = document.querySelectorAll(".filter");

let products = [];
let bag = [];

// Constrói elementos com texto seguro, sem inserir conteúdo do catálogo como HTML.
function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

// Carrega os produtos, recupera a sacolinha e apresenta uma mensagem amigável em caso de falha.
async function loadProducts() {
  try {
    const response = await fetch("./produtos.json");
    if (!response.ok) {
      throw new Error(`O catálogo respondeu com o status ${response.status}.`);
    }

    const catalog = await response.json();
    if (!Array.isArray(catalog)) {
      throw new Error("O catálogo não está no formato esperado.");
    }

    products = catalog.filter((product) => product && product.id != null && product.nome);
    restoreBag();
    renderProducts(products);
    renderBag();
  } catch (error) {
    console.error("Não foi possível carregar o catálogo:", error);
    showCatalogMessage("Não conseguimos carregar os amigurumis agora. Confira sua conexão e tente novamente.");
  }
}

// Exibe avisos e estados vazios dentro da própria vitrine.
function showCatalogMessage(message) {
  productGrid.replaceChildren();
  const messageBox = createElement("div", "col-12");
  messageBox.append(createElement("p", "catalog-message", message));
  productGrid.append(messageBox);
}

// Mostra apenas os produtos que correspondem ao filtro escolhido.
function renderProducts(items) {
  productGrid.replaceChildren();

  if (items.length === 0) {
    showCatalogMessage("Não encontramos produtos para este filtro.");
    return;
  }

  items.forEach((product) => {
    const column = createElement("div", "col-12 col-sm-6 col-lg-3");
    const card = createElement("article", "product-card h-100");
    const imageButton = createElement("button", "product-image-button");
    const image = createElement("img");
    image.src = product.imagem;
    image.alt = product.nome;
    imageButton.type = "button";
    imageButton.setAttribute("aria-label", `Ver detalhes de ${product.nome}`);
    imageButton.append(image);
    imageButton.addEventListener("click", () => openModal(product));

    const info = createElement("div", "product-info");
    const nameGroup = document.createElement("div");
    nameGroup.append(
      createElement("p", "product-category", formatLabel(product.categoria)),
      createElement("h3", "", product.nome)
    );
    info.append(nameGroup, createElement("span", "availability", availabilityLabel(product)));

    const addButton = createElement("button", "add-button", "Adicionar");
    addButton.type = "button";
    addButton.addEventListener("click", () => addToBag(product));

    card.append(imageButton, info, addButton);
    column.append(card);
    productGrid.append(column);
  });
}

// Traduz os valores internos do catálogo para rótulos legíveis.
function formatLabel(value = "") {
  return value.replaceAll("-", " ").replaceAll("_", " ");
}

function availabilityLabel(product) {
  return product.disponibilidade === "pronta-entrega" ? "Pronta entrega" : "Sob encomenda";
}

// Preenche e abre o modal do Bootstrap; a observação, quando existir, fica sempre por último.
function openModal(product) {
  const modalContent = document.querySelector("#product-modal-content");
  const row = createElement("div", "row g-0");
  const imageColumn = createElement("div", "col-md-6");
  const image = createElement("img", "modal-product-image");
  image.src = product.imagem;
  image.alt = product.nome;
  imageColumn.append(image);

  const details = createElement("div", "col-md-6 modal-details");
  const title = createElement("h2", "", product.nome);
  title.id = "productModalTitle";
  details.append(
    createElement("p", "eyebrow", formatLabel(product.categoria)),
    title,
    createElement("p", "availability", availabilityLabel(product)),
    createElement("p", "", product.descricao || "")
  );

  if (product.material) {
    details.append(createDetailLine("Material", product.material));
  }
  if (product.cuidados) {
    details.append(createDetailLine("Cuidados", product.cuidados));
  }

  const addButton = createElement("button", "add-button", "Adicionar à sacolinha");
  addButton.type = "button";
  addButton.addEventListener("click", () => addToBag(product));
  details.append(addButton);

  if (product.observacao) {
    details.append(createElement("p", "origin", product.observacao));
  }

  row.append(imageColumn, details);
  modalContent.replaceChildren(row);

  if (window.bootstrap) {
    window.bootstrap.Modal.getOrCreateInstance(document.querySelector("#productModal")).show();
  }
}

// Cria uma linha de detalhe do produto para o modal.
function createDetailLine(label, value) {
  const line = document.createElement("p");
  const strong = createElement("strong", "", `${label}: `);
  line.append(strong, document.createTextNode(value));
  return line;
}

// Adiciona uma unidade à sacolinha e atualiza a tela e o armazenamento local.
function addToBag(product) {
  bag.push(product);
  renderBag();
  persistBag();
}

// Remove somente a unidade escolhida, mesmo quando há itens repetidos.
function removeFromBag(index) {
  bag.splice(index, 1);
  renderBag();
  persistBag();
}

// Desenha o conteúdo da sacolinha e mantém contador e resumo sincronizados.
function renderBag() {
  bagItems.replaceChildren();

  bag.forEach((product, index) => {
    const item = createElement("article", "bag-item");
    const image = createElement("img");
    image.src = product.imagem;
    image.alt = "";

    const details = document.createElement("div");
    details.append(
      createElement("h3", "", product.nome),
      createElement("span", "", availabilityLabel(product))
    );

    const removeButton = createElement("button", "bag-remove", "×");
    removeButton.type = "button";
    removeButton.setAttribute("aria-label", `Remover ${product.nome} da sacolinha`);
    removeButton.addEventListener("click", () => removeFromBag(index));
    item.append(image, details, removeButton);
    bagItems.append(item);
  });

  bagCount.textContent = bag.length;
  bagTotal.textContent = `${bag.length} ${bag.length === 1 ? "item" : "itens"}`;
}

// Salva somente os identificadores; uma falha de armazenamento não impede o uso da página.
function persistBag() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bag.map((product) => product.id)));
  } catch (error) {
    console.warn("Não foi possível salvar a sacolinha neste dispositivo:", error);
  }
}

// Recupera os itens salvos e ignora identificadores que já não existem no catálogo.
function restoreBag() {
  try {
    const savedIds = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(savedIds)) {
      throw new Error("O conteúdo salvo não é uma lista de produtos.");
    }

    bag = savedIds
      .map((id) => products.find((product) => product.id === id))
      .filter(Boolean);
  } catch (error) {
    console.warn("Não foi possível recuperar a sacolinha salva:", error);
    bag = [];
  }
}

// Aplica filtros de categoria ou disponibilidade usando os valores do catálogo.
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(".filter.active")?.classList.remove("active");
    button.classList.add("active");

    const value = button.dataset.filter;
    const [explicitType, explicitValue] = value.includes(":") ? value.split(":", 2) : [];
    const filterValue = explicitValue || value;
    const filterType = button.dataset.filterType || explicitType;

    const filteredProducts = value === "todos"
      ? products
      : products.filter((product) => {
          if (filterType === "categoria") return product.categoria === filterValue;
          if (filterType === "disponibilidade") return product.disponibilidade === filterValue;
          return product.categoria === filterValue || product.disponibilidade === filterValue;
        });

    renderProducts(filteredProducts);
  });
});

// Registra o service worker quando o navegador oferece suporte a PWA.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch((error) => {
      console.warn("Não foi possível ativar o modo offline:", error);
    });
  });
}

loadProducts();
