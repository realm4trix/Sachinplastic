let cart = {};
let lang = "en";

// Enter Shop Curtain Animation
function enterShop() {
  document.getElementById("splashScreen").classList.add("entered");
  document.getElementById("mainApp").classList.add("revealed");
  document.body.classList.remove("locked");
}

function reopenSplash() {
  document.getElementById("splashScreen").classList.remove("entered");
  document.body.classList.add("locked");
}

// Render Product Grid
function renderGrid() {
  const grid = document.getElementById("productGrid");
  grid.innerHTML = ITEMS.map((item) => {
    const qty = cart[item.id] || 0;
    const title = lang === "hi" ? item.nameHi : item.name;
    const ctrl = qty === 0
      ? `<button type="button" class="btn-add" onclick="updateQty('${item.id}', 1)">ADD +</button>`
      : `<div class="stepper">
           <button type="button" onclick="updateQty('${item.id}', -1)">−</button>
           <span>${qty}</span>
           <button type="button" onclick="updateQty('${item.id}', 1)">+</button>
         </div>`;

    return `
      <div class="card">
        <div class="card-media">
          <span class="card-code">${item.code}</span>
          <img src="${item.img}" alt="${item.name}" loading="lazy" />
        </div>
        <div class="card-body">
          <div class="card-title">${title}</div>
          <div class="card-spec">${item.spec}</div>
          <div class="card-footer">
            <div>
              <span class="price-label">₹${item.price}</span>
              <span class="price-sub">DEMO RATE</span>
            </div>
            ${ctrl}
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function updateQty(id, delta) {
  const next = (cart[id] || 0) + delta;
  if (next <= 0) delete cart[id];
  else cart[id] = next;
  renderGrid();
  syncCartUI();
}

function syncCartUI() {
  let units = 0;
  let total = 0;
  Object.entries(cart).forEach(([id, qty]) => {
    const p = ITEMS.find((x) => x.id === id);
    if (p) {
      units += qty;
      total += p.price * qty;
    }
  });

  document.getElementById("navCartCount").textContent = units;
  const bar = document.getElementById("floatingBar");
  if (units > 0) {
    bar.classList.add("visible");
    document.getElementById("fbCount").textContent = `${units} ITEM${units > 1 ? "S" : ""}`;
    document.getElementById("fbTotal").textContent = `₹${total.toLocaleString("en-IN")} EST.`;
  } else {
    bar.classList.remove("visible");
  }
  renderDrawer(units, total);
}

function renderDrawer(units, total) {
  const box = document.getElementById("drawerItems");
  const bill = document.getElementById("billPanel");
  const inputs = document.getElementById("checkoutInputs");
  const keys = Object.keys(cart);

  if (keys.length === 0) {
    box.innerHTML = `<p style="text-align:center; color:var(--ink-muted); padding:2rem 0; font-family:var(--font-mono); font-size:0.85rem;">CART IS EMPTY // TAP ADD ON PRODUCTS</p>`;
    bill.style.display = "none";
    inputs.style.display = "none";
    return;
  }

  bill.style.display = "block";
  inputs.style.display = "flex";
  document.getElementById("billUnits").textContent = units;
  document.getElementById("billTotal").textContent = `₹${total.toLocaleString("en-IN")}`;

  box.innerHTML = keys.map((id) => {
    const p = ITEMS.find((x) => x.id === id);
    const q = cart[id];
    return `
      <div class="cart-row">
        <div>
          <div style="font-weight:700; font-size:0.92rem;">${p.name}</div>
          <div style="font-family:var(--font-mono); font-size:0.76rem; color:var(--ink-muted);">₹${p.price} × ${q} = ₹${(p.price * q).toLocaleString("en-IN")}</div>
        </div>
        <div class="stepper">
          <button type="button" onclick="updateQty('${p.id}', -1)">−</button>
          <span>${q}</span>
          <button type="button" onclick="updateQty('${p.id}', 1)">+</button>
        </div>
      </div>
    `;
  }).join("");
}

function openCart() {
  document.getElementById("receiptCard").classList.remove("show");
  syncCartUI();
  document.getElementById("cartModal").classList.add("open");
}

function closeCart() {
  document.getElementById("cartModal").classList.remove("open");
}

function outsideClose(e) {
  if (e.target.id === "cartModal") closeCart();
}

function getOrderData() {
  const name = document.getElementById("buyerName").value.trim() || "Wholesale Buyer";
  const phone = document.getElementById("buyerPhone").value.trim();
  const note = document.getElementById("buyerNote").value.trim();
  let list = [];
  let total = 0;

  Object.entries(cart).forEach(([id, qty], i) => {
    const p = ITEMS.find((x) => x.id === id);
    const sub = p.price * qty;
    total += sub;
    list.push(`${i + 1}. ${p.name} — Qty: ${qty} (Est. ₹${sub})`);
  });

  return { name, phone, note, list, total };
}

// 1. Place Order via WhatsApp
function orderViaWhatsApp() {
  const { name, phone, note, list, total } = getOrderData();
  if (!list.length) return;

  const text =
    `*WHOLESALE ORDER // SACHIN PLASTIC*\n\n` +
    `*Buyer:* ${name}\n` +
    (phone ? `*Phone:* ${phone}\n` : "") +
    (note ? `*Note:* ${note}\n` : "") +
    `\n*Selected Items:*\n${list.join("\n")}\n\n` +
    `*Estimated Total:* ₹${total.toLocaleString("en-IN")}\n` +
    `Please confirm stock availability & final rate.`;

  window.open(`https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}

// 2. Send Order Directly Without Opening WhatsApp
async function orderDirectOnline() {
  const { name, phone, note, list, total } = getOrderData();
  if (!phone || phone.length < 10) {
    alert("Please enter a valid 10-digit mobile number so the shop can confirm your order.");
    document.getElementById("buyerPhone").focus();
    return;
  }

  const btn = document.getElementById("directBtn");
  btn.disabled = true;
  btn.textContent = "TRANSMITTING ORDER...";

  const orderId = "SP-" + Math.floor(1000 + Math.random() * 9000);

  if (SHOP_EMAIL && !SHOP_EMAIL.includes("your-email")) {
    try {
      await fetch(`https://formsubmit.co/ajax/${SHOP_EMAIL}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          _subject: `Order ${orderId} - Sachin Plastic (${name})`,
          Order_ID: orderId,
          Buyer: name,
          Phone: phone,
          Note: note || "None",
          Items: list.join(" | "),
          Estimated_Total: `₹${total}`
        })
      });
    } catch (e) {}
  }

  document.getElementById("drawerItems").style.display = "none";
  document.getElementById("billPanel").style.display = "none";
  document.getElementById("checkoutInputs").style.display = "none";
  document.getElementById("receiptMsg").innerHTML =
    `ID: <strong>${orderId}</strong> // Your list of <strong>${list.length} item(s)</strong> (Est. ₹${total.toLocaleString("en-IN")}) has been sent directly to Sachin Plastic. We will call <strong>${phone}</strong> shortly.`;
  document.getElementById("receiptCard").classList.add("show");

  btn.disabled = false;
  btn.textContent = "SEND LIST DIRECTLY (WITHOUT WHATSAPP)";
}

function clearAndClose() {
  cart = {};
  document.getElementById("drawerItems").style.display = "block";
  document.getElementById("receiptCard").classList.remove("show");
  renderGrid();
  syncCartUI();
  closeCart();
}

function toggleLang() {
  lang = lang === "en" ? "hi" : "en";
  document.getElementById("langToggle").textContent = lang === "en" ? "हिंदी" : "EN";
  document.querySelectorAll("[data-en]").forEach((el) => {
    el.textContent = el.getAttribute(`data-${lang}`);
  });
  renderGrid();
}

renderGrid();
