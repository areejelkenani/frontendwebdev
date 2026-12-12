// script.js (catalog page)
// Loads the catalog, lets an approved client build a cart and place an order.
// The cart only shows an ESTIMATE: the server works out the real prices, MOQ and stock.

let currentUser = null;
let products = [];
let cart = []; // [{ productId, quantity }]

const productGrid = document.getElementById('productGrid');
const cartLines = document.getElementById('cartLines');
const cartTotal = document.getElementById('cartTotal');
const placeOrderBtn = document.getElementById('placeOrderBtn');

// Same bulk-tier rule as the server, used only to preview the price
function previewLine(product, quantity) {
    const isBulk = quantity >= product.bulkTierQty;
    const unitPrice = isBulk ? product.bulkUnitPrice : product.unitPrice;
    return { isBulk, unitPrice, lineTotal: Math.round(unitPrice * 100) * quantity / 100 };
}

function canOrder() {
    return currentUser && currentUser.role === 'client' && currentUser.approvalStatus === 'approved';
}

function stockBadge(product) {
    if (product.stockQty === 0) return '<span class="badge badge-low">Out of stock</span>';
    if (product.isLowStock) return `<span class="badge badge-low">Low stock: ${product.stockQty} left</span>`;
    return `<span class="meta">${product.stockQty} in stock</span>`;
}

function renderProducts() {
    if (products.length === 0) {
        productGrid.innerHTML = '<p class="empty">No products in the catalog yet.</p>';
        return;
    }

    // Staggered fade-in: each card starts 0.06s after the one before it (the 7th card onwards waits 0.36s)
    productGrid.innerHTML = products.map((product, index) => `
        <article class="product-card" style="animation-delay: ${index < 6 ? (index * 0.06).toFixed(2) : '0.36'}s">
            ${product.category ? `<span class="badge badge-category">${esc(product.category)}</span>` : ''}
            <h3>${esc(product.name)}</h3>
            <div class="price">${formatMoney(product.unitPrice)} <small>per ${esc(product.unit)}</small></div>
            <div class="bulk-note">Bulk: ${formatMoney(product.bulkUnitPrice)} each from ${product.bulkTierQty} units</div>
            <div class="meta">Minimum order: ${product.minOrderQty} &middot; ${stockBadge(product)}</div>
            <button class="btn btn-light btn-small" id="details-${product.id}">View details</button>
            ${canOrder() ? `
            <div class="add-row">
                <input type="number" id="qty-${product.id}" min="${product.minOrderQty}" step="1"
                       value="${product.minOrderQty}" aria-label="Quantity for ${esc(product.name)}">
                <button class="btn btn-small" id="add-${product.id}"
                        ${product.stockQty < product.minOrderQty ? 'disabled' : ''}>Add to order</button>
            </div>` : ''}
        </article>`).join('');

    // The buttons now exist in the page, so connect each one to its product
    for (const product of products) {
        onClick(`details-${product.id}`, () => showDetails(product.id));
        onClick(`add-${product.id}`, () => addToCart(product.id));
    }
}

function renderCart() {
    if (cart.length === 0) {
        cartLines.innerHTML = '<p class="empty">Your cart is empty.</p>';
        cartTotal.textContent = formatMoney(0);
        placeOrderBtn.disabled = true;
        return;
    }

    let totalCents = 0;
    cartLines.innerHTML = cart.map((item) => {
        const product = products.find((p) => p.id === item.productId);
        const line = previewLine(product, item.quantity);
        totalCents += Math.round(line.lineTotal * 100);
        return `
            <div class="cart-line">
                <div>
                    <strong>${esc(product.name)}</strong><br>
                    ${item.quantity} &times; ${formatMoney(line.unitPrice)}
                    <span class="badge ${line.isBulk ? 'badge-bulk' : ''}">${line.isBulk ? 'Bulk' : 'Standard'}</span><br>
                    <button class="link-btn" id="remove-${product.id}">Remove</button>
                </div>
                <div>${formatMoney(line.lineTotal)}</div>
            </div>`;
    }).join('');

    cartTotal.textContent = formatMoney(totalCents / 100);
    placeOrderBtn.disabled = !canOrder();

    for (const item of cart) {
        onClick(`remove-${item.productId}`, () => removeFromCart(item.productId));
    }
}

// Removes one product from the cart (findIndex + splice, as in the Lecture 8 CRUD example)
function removeFromCart(productId) {
    const index = cart.findIndex((item) => item.productId === productId);
    if (index >= 0) {
        cart.splice(index, 1);
    }
    renderCart();
}

function addToCart(productId) {
    const product = products.find((p) => p.id === productId);
    const quantity = Number(document.getElementById(`qty-${productId}`).value);

    if (!Number.isInteger(quantity) || quantity < product.minOrderQty) {
        showToast(`${product.name}: the minimum order is ${product.minOrderQty}`, 'error');
        return;
    }
    if (quantity > product.stockQty) {
        showToast(`${product.name}: only ${product.stockQty} in stock`, 'error');
        return;
    }

    const existing = cart.find((item) => item.productId === productId);
    if (existing) {
        existing.quantity = quantity;
    } else {
        cart.push({ productId, quantity });
    }
    renderCart();
    showToast(`${product.name} added (${quantity})`);
}

async function placeOrder() {
    placeOrderBtn.disabled = true;
    try {
        const data = await apiRequest('/orders', { method: 'POST', body: { items: cart } });
        cart = [];
        renderCart();
        showToast(`Order placed: ${data.invoice.invoiceNumber}`);
        setTimeout(() => { window.location.href = `invoice.html?id=${data.invoice.orderId}`; }, 1200);
    } catch (error) {
        showToast(error.message, 'error');
        placeOrderBtn.disabled = false;
        loadProducts(); // stock may have changed, so show the latest numbers
    }
}

// Opening a product also sets the lastViewedProduct cookie on the server
async function showDetails(productId) {
    try {
        const { product } = await apiRequest(`/products/${productId}`);
        openModal(`
            <h2>${esc(product.name)}</h2>
            <p class="meta">${esc(product.category || 'Uncategorised')} &middot; sold per ${esc(product.unit)}</p>
            <table>
                <tr><th>Standard price</th><td>${formatMoney(product.unitPrice)}</td></tr>
                <tr><th>Bulk price</th><td>${formatMoney(product.bulkUnitPrice)} from ${product.bulkTierQty} units</td></tr>
                <tr><th>Minimum order</th><td>${product.minOrderQty}</td></tr>
                <tr><th>In stock</th><td>${product.stockQty}</td></tr>
            </table>`);
        loadLastViewed();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function loadLastViewed() {
    const box = document.getElementById('lastViewed');
    try {
        const { product } = await apiRequest('/products/last-viewed');
        box.innerHTML = `You last viewed <strong>${esc(product.name)}</strong>.
            <button class="link-btn" id="lastViewedBtn">View again</button>`;
        onClick('lastViewedBtn', () => showDetails(product.id));
        box.classList.remove('hidden');
    } catch (error) {
        box.classList.add('hidden'); // 404 simply means nothing viewed yet
    }
}

async function loadProducts() {
    productGrid.innerHTML = spinnerHtml();
    try {
        const data = await apiRequest('/products');
        products = data.products;
        renderProducts();
        renderCart();
    } catch (error) {
        productGrid.innerHTML = `<p class="empty">${esc(error.message)}</p>`;
    }
}

placeOrderBtn.addEventListener('click', placeOrder);

async function init() {
    currentUser = await loadCurrentUser();
    if (!currentUser) return;

    if (currentUser.role === 'admin') {
        document.getElementById('cartPanel').classList.add('hidden');
        document.getElementById('layout').style.gridTemplateColumns = '1fr';
    } else if (currentUser.approvalStatus !== 'approved') {
        document.getElementById('approvalNotice').classList.remove('hidden');
    }

    await loadProducts();
    await loadLastViewed();
}

init();
