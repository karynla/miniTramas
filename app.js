// Mantém os itens escolhidos entre visitas usando os IDs do catálogo.
const STORAGE_KEY = "mini-tramas-sacolinha-v2";
const productGrid = document.querySelector("#products");
const bagItems = document.querySelector("#bag-items");
const bagCount = document.querySelector("#bag-count");
const bagTotal = document.querySelector("#bag-total");
const filterButtons = document.querySelectorAll(".filter");

let products = [];
let bag = [];

// Cria elementos com texto seguro, sem inserir conteúdo do catálogo como HTML.
function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

// Carrega os produtos e recupera a sacolinha local.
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

// Renderiza os cards com as imagens reais informadas em produtos.json.
function renderProducts(items) {
  productGrid.replaceChildren();

  if (items.length === 0) {
    productGrid.append(makeElement("p", "catalog-message", "Nenhum produto encontrado."));
    return;
  }

  items.forEach((product) => {
    const card = makeElement("article", "product-card");
    const photoArea = makeElement("div", "product-photo");

    if (product.imagem) {
      const image = makeElement("img");
      image.src = product.imagem;
      image.alt = product.nome;
      photoArea.append(image);
    } else {
      photoArea.classList.add("photo-pending");
      photoArea.append(
        makeElement("span", "pending-dash", "—"),
        makeElement("span", "", "Foto a confirmar")
      );
    }

    const body = makeElement("div", "product-body");
    body.append(
      makeElement("p", "product-category", categoryLabel(product.categoria)),
      makeElement("h3", "product-name", product.nome)
    );
    if (product.descricao) {
      body.append(makeElement("p", "product-description", product.descricao));
    }

    const actions = makeElement("div", "product-actions");
    const detailsButton = makeElement("button", "button-peek", "Espiar");
    detailsButton.type = "button";
    detailsButton.addEventListener("click", () => openProductModal(product));

    const addButton = makeElement("button", "button-add", "Botar na sacola");
    addButton.type = "button";
    addButton.addEventListener("click", () => addToBag(product));
    actions.append(detailsButton, addButton);
    body.append(actions);

    if (product.observacao) {
      body.append(makeElement("p", "product-note", `Obs.: ${product.observacao}`));
    }

    card.append(photoArea, body);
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
  if (product.disponibilidade === "pronta-entrega") return "Pronta entrega";
  if (product.disponibilidade === "sob-encomenda") return "Sob encomenda";
  return "";
}

// Preenche e abre o modal do produto selecionado.
function openProductModal(product) {
  const modalContent = document.querySelector("#product-modal-content");
  const row = makeElement("div", "row g-0");
  const imageColumn = makeElement("div", "col-md-6 modal-photo-column");

  if (product.imagem) {
    const image = makeElement("img", "modal-product-image");
    image.src = product.imagem;
    image.alt = product.nome;
    imageColumn.append(image);
  } else {
    imageColumn.append(makeElement("div", "modal-photo-pending", "Foto a confirmar"));
  }

  const details = makeElement("div", "col-md-6 modal-details");
  details.append(
    makeElement("p", "product-category", categoryLabel(product.categoria)),
    makeElement("h2", "", product.nome)
  );
  if (availabilityLabel(product)) {
    details.append(makeElement("p", "availability", availabilityLabel(product)));
  }
  if (product.descricao && product.descricao !== "Foto a confirmar") {
    details.append(makeElement("p", "", product.descricao));
  }
  if (product.material) {
    details.append(makeDetail("Material", product.material));
  }
  if (product.cuidados) {
    details.append(makeDetail("Cuidados", product.cuidados));
  }

  const addButton = makeElement("button", "button-add", "Botar na sacola");
  addButton.type = "button";
  addButton.addEventListener("click", () => addToBag(product));
  details.append(addButton);

  if (product.observacao) {
    details.append(makeElement("p", "product-note", `Obs.: ${product.observacao}`));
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

// Mantém os itens e os dois contadores da sacolinha sincronizados.
function renderBag() {
  bagItems.replaceChildren();

  bag.forEach((product, index) => {
    const item = makeElement("article", "bag-item");
    if (product.imagem) {
      const image = makeElement("img");
      image.src = product.imagem;
      image.alt = "";
      item.append(image);
    }

    const details = document.createElement("div");
    details.append(
      makeElement("h3", "", product.nome),
      makeElement("span", "", availabilityLabel(product) || categoryLabel(product.categoria))
    );

    const removeButton = makeElement("button", "bag-remove", "×");
    removeButton.type = "button";
    removeButton.setAttribute("aria-label", `Remover ${product.nome} da sacolinha`);
    removeButton.addEventListener("click", () => removeFromBag(index));
    item.append(details, removeButton);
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

// Aplica o filtro de disponibilidade ou categoria escolhido.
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

// Registra o service worker apenas quando o navegador oferece suporte.
if (navigator.serviceWorker) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch((error) => {
      console.warn("Não foi possível registrar o service worker:", error);
    });
  });
}

loadProducts();
