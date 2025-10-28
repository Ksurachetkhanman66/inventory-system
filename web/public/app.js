const API = location.origin.replace(":3000", ":5000");
document.getElementById("apiBase").textContent = API;

const grid = document.getElementById("grid");
const tpl = document.getElementById("card-tpl");
const skeletonTpl = document.getElementById("card-skeleton");
const pagination = document.getElementById("pagination");

const qSearch = document.getElementById("search");
const btnSearch = document.getElementById("btnSearch");
const btnClear = document.getElementById("btnClear");
const pageSize = document.getElementById("pageSize");
const form = document.getElementById("create-form");

let state = { page: 1, limit: Number(pageSize.value), search: "" };

function showSkeletons(n=8){
  grid.innerHTML = "";
  for(let i=0;i<n;i++){
    grid.appendChild(skeletonTpl.content.cloneNode(true));
  }
}

async function fetchItems(){
  showSkeletons(state.limit);
  const params = new URLSearchParams({ page: state.page, limit: state.limit });
  if (state.search) params.set("search", state.search);
  const res = await fetch(`${API}/items?` + params.toString());
  const data = await res.json();
  renderGrid(data.items);
  renderPagination(data.page, Math.ceil(data.total / data.limit));
}

function renderGrid(items){
  grid.innerHTML = "";
  for(const it of items){
    const node = tpl.content.cloneNode(true);
    const img = node.querySelector("img");
    img.src = it.image_url || "https://images.unsplash.com/photo-1519389950473-47ba0277781c";
    img.alt = it.name;

    node.querySelector('[data-field="sku"]').textContent = it.sku;
    node.querySelector('[data-field="name"]').textContent = it.name;
    node.querySelector('[data-field="qty"]').textContent = it.qty;
    node.querySelector('[data-field="unit"]').textContent = it.unit;

    const amount = node.querySelector('[data-field="amount"]');

    node.querySelector('[data-act="inc"]').addEventListener("click", async () => {
      const amt = Number(amount.value || 1);
      await fetch(`${API}/items/${it.id}/increase`, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ amount: amt })});
      fetchItems();
    });
    node.querySelector('[data-act="dec"]').addEventListener("click", async () => {
      const amt = Number(amount.value || 1);
      await fetch(`${API}/items/${it.id}/decrease`, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ amount: amt })});
      fetchItems();
    });
    node.querySelector('[data-act="del"]').addEventListener("click", async () => {
      if(!confirm("ลบรายการนี้?")) return;
      await fetch(`${API}/items/${it.id}`, { method:"DELETE" });
      fetchItems();
    });

    grid.appendChild(node);
  }
}

function renderPagination(current, total){
  pagination.innerHTML = "";
  const mk = (label, page, disabled=false) => {
    const btn = document.createElement("button");
    btn.textContent = label;
    btn.className = "btn";
    if(disabled){ btn.disabled = true; btn.className += " opacity-50"; }
    btn.addEventListener("click", () => { state.page = page; fetchItems(); });
    return btn;
  };
  pagination.appendChild(mk("«", 1, current===1));
  pagination.appendChild(mk("‹", Math.max(1,current-1), current===1));
  const span = document.createElement("span");
  span.className = "px-3 py-2 text-sm";
  span.textContent = `หน้า ${current} / ${total}`;
  pagination.appendChild(span);
  pagination.appendChild(mk("›", Math.min(total,current+1), current===total));
  pagination.appendChild(mk("»", total, current===total));
}

btnSearch.addEventListener("click", () => {
  state.search = qSearch.value.trim();
  state.page = 1;
  fetchItems();
});
btnClear.addEventListener("click", () => {
  qSearch.value = "";
  state.search = "";
  state.page = 1;
  fetchItems();
});
pageSize.addEventListener("change", () => {
  state.limit = Number(pageSize.value);
  state.page = 1;
  fetchItems();
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const sku = document.getElementById("sku").value.trim();
  const name = document.getElementById("name").value.trim();
  const imageUrl = document.getElementById("imageUrl").value.trim() || null;
  const qty = Number(document.getElementById("qty").value || 0);
  const unit = document.getElementById("unit").value.trim() || "pcs";
  if (!sku || !name) return alert("กรอก SKU และชื่อสินค้า");
  await fetch(`${API}/items`, {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({ sku, name, qty, unit, imageUrl })
  });
  form.reset();
  fetchItems();
});

fetchItems();
