// admin.js
// The supplier's dashboard. Each tab loads its own data from the API:
//   Pending clients (UC03), Products (UC05), Low stock (UC06), Orders (UC09), Users (UC11), Sales summary (UC06).
// The server checks the admin role on every request; hiding buttons here is only for convenience.

let currentUser = null;
let products = [];
let users = [];

// Next statuses an order can move to (the server enforces the same rule)
const NEXT_STATUSES = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['shipped', 'cancelled'],
    shipped: ['delivered'],
    delivered: [],
    cancelled: []
};

function panel(name) {
    return document.getElementById(`tab-${name}`);
}

function setCount(elementId, count) {
    const badge = document.getElementById(elementId);
    badge.textContent = count;
    if (count === 0) {
        badge.classList.add('hidden');
    } else {
        badge.classList.remove('hidden');
    }
}

// ---------- Tabs ----------

const loaders = {
    pending: loadPending,
    products: loadProducts,
    lowstock: loadLowStock,
    orders: loadOrders,
    users: loadUsers,
    sales: loadSales
};

const TAB_NAMES = ['pending', 'products', 'lowstock', 'orders', 'users', 'sales'];

// Highlights the chosen tab button, shows its panel, hides the others, then loads its data
function showTab(name) {
    for (const tabName of TAB_NAMES) {
        const button = document.getElementById(`btn-${tabName}`);
        if (tabName === name) {
            button.classList.add('active');
            panel(tabName).classList.remove('hidden');
        } else {
            button.classList.remove('active');
            panel(tabName).classList.add('hidden');
        }
    }
    loaders[name]();
}

for (const tabName of TAB_NAMES) {
    onClick(`btn-${tabName}`, () => showTab(tabName));
}

// ---------- Pending clients (UC03) ----------

async function loadPending() {
    const box = panel('pending');
    box.innerHTML = spinnerHtml();
    try {
        const { users: pending } = await apiRequest('/users?status=pending');
        setCount('pendingCount', pending.length);

        if (pending.length === 0) {
            box.innerHTML = '<p class="empty">No restaurants are waiting for approval.</p>';
            return;
        }
        box.innerHTML = `
            <table>
                <thead><tr><th>Restaurant</th><th>Email</th><th>Phone</th><th>Address</th><th>Registered</th><th></th></tr></thead>
                <tbody>
                    ${pending.map((user) => `
                        <tr>
                            <td>${esc(user.businessName)}</td>
                            <td>${esc(user.email)}</td>
                            <td>${esc(user.phone || '-')}</td>
                            <td>${esc(user.address || '-')}</td>
                            <td>${formatDate(user.createdAt)}</td>
                            <td class="actions">
                                <button class="btn btn-small" id="approve-${user.id}">Approve</button>
                                <button class="btn btn-small btn-danger" id="reject-${user.id}">Reject</button>
                            </td>
                        </tr>`).join('')}
                </tbody>
            </table>`;

        for (const user of pending) {
            onClick(`approve-${user.id}`, () => decideClient(user.id, 'approved'));
            onClick(`reject-${user.id}`, () => decideClient(user.id, 'rejected'));
        }
    } catch (error) {
        box.innerHTML = `<p class="empty">${esc(error.message)}</p>`;
    }
}

async function decideClient(userId, status) {
    try {
        const data = await apiRequest(`/users/${userId}/approval`, { method: 'PATCH', body: { status } });
        showToast(`${data.user.businessName} ${status}`);
        loadPending();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ---------- Products (UC05) ----------

async function loadProducts() {
    const box = panel('products');
    box.innerHTML = spinnerHtml();
    try {
        const data = await apiRequest('/products');
        products = data.products;

        box.innerHTML = `
            <div class="toolbar">
                <h2>Products</h2>
                <button class="btn" id="addProductBtn">Add product</button>
            </div>
            ${products.length === 0 ? '<p class="empty">No products yet.</p>' : `
            <table>
                <thead><tr><th>Name</th><th>Unit</th><th>Price</th><th>MOQ</th><th>Bulk</th><th>Stock</th><th></th></tr></thead>
                <tbody>
                    ${products.map((product) => `
                        <tr>
                            <td>${esc(product.name)}<br><span class="meta">${esc(product.category || '')}</span></td>
                            <td>${esc(product.unit)}</td>
                            <td>${formatMoney(product.unitPrice)}</td>
                            <td>${product.minOrderQty}</td>
                            <td>${formatMoney(product.bulkUnitPrice)} from ${product.bulkTierQty}</td>
                            <td>${product.stockQty} ${product.isLowStock ? '<span class="badge badge-low">Low</span>' : ''}</td>
                            <td class="actions">
                                <button class="btn btn-small btn-light" id="edit-product-${product.id}">Edit</button>
                                <button class="btn btn-small btn-danger" id="delete-product-${product.id}">Delete</button>
                            </td>
                        </tr>`).join('')}
                </tbody>
            </table>`}`;

        onClick('addProductBtn', () => openProductForm(null));
        for (const product of products) {
            onClick(`edit-product-${product.id}`, () => openProductForm(product));
            onClick(`delete-product-${product.id}`, () => deleteProduct(product.id));
        }
    } catch (error) {
        box.innerHTML = `<p class="empty">${esc(error.message)}</p>`;
    }
}

function openProductForm(product) {
    const p = product || {};
    openModal(`
        <h2>${product ? 'Edit product' : 'Add product'}</h2>
        <form id="productForm" novalidate>
            <div class="field"><label for="pName">Name</label><input id="pName" value="${esc(p.name || '')}" maxlength="150"></div>
            <div class="form-grid">
                <div class="field"><label for="pCategory">Category</label><input id="pCategory" value="${esc(p.category || '')}" maxlength="80"></div>
                <div class="field"><label for="pUnit">Unit (e.g. 5kg bag)</label><input id="pUnit" value="${esc(p.unit || '')}" maxlength="30"></div>
                <div class="field"><label for="pUnitPrice">Standard price</label><input id="pUnitPrice" type="number" step="0.01" min="0.01" value="${p.unitPrice ?? ''}"></div>
                <div class="field"><label for="pBulkPrice">Bulk price</label><input id="pBulkPrice" type="number" step="0.01" min="0.01" value="${p.bulkUnitPrice ?? ''}"></div>
                <div class="field"><label for="pMoq">Minimum order (MOQ)</label><input id="pMoq" type="number" step="1" min="1" value="${p.minOrderQty ?? 1}"></div>
                <div class="field"><label for="pBulkQty">Bulk price from</label><input id="pBulkQty" type="number" step="1" min="1" value="${p.bulkTierQty ?? ''}"></div>
                <div class="field"><label for="pStock">Stock</label><input id="pStock" type="number" step="1" min="0" value="${p.stockQty ?? 0}"></div>
                <div class="field"><label for="pThreshold">Low-stock alert at</label><input id="pThreshold" type="number" step="1" min="0" value="${p.lowStockThreshold ?? 10}"></div>
            </div>
            <button type="submit" class="btn btn-block">Save product</button>
            <p id="productMessage" class="form-message error"></p>
        </form>`);

    document.getElementById('productForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const body = {
            name: document.getElementById('pName').value,
            category: document.getElementById('pCategory').value,
            unit: document.getElementById('pUnit').value,
            unitPrice: document.getElementById('pUnitPrice').value,
            bulkUnitPrice: document.getElementById('pBulkPrice').value,
            minOrderQty: document.getElementById('pMoq').value,
            bulkTierQty: document.getElementById('pBulkQty').value,
            stockQty: document.getElementById('pStock').value,
            lowStockThreshold: document.getElementById('pThreshold').value
        };
        try {
            if (product) {
                await apiRequest(`/products/${product.id}`, { method: 'PUT', body });
            } else {
                await apiRequest('/products', { method: 'POST', body });
            }
            closeModal();
            showToast(product ? 'Product updated' : 'Product added');
            loadProducts();
            refreshLowStockCount();
        } catch (error) {
            // The server's validation message is shown inside the form
            document.getElementById('productMessage').textContent = error.message;
        }
    });
}

async function deleteProduct(productId) {
    const product = products.find((p) => p.id === productId);
    if (!confirm(`Delete ${product.name}? This cannot be undone.`)) return;
    try {
        await apiRequest(`/products/${productId}`, { method: 'DELETE' });
        showToast('Product deleted');
        loadProducts();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ---------- Low stock (UC06) ----------

async function refreshLowStockCount() {
    try {
        const { count } = await apiRequest('/products/low-stock');
        setCount('lowStockCount', count);
    } catch (error) {
        // the count badge is optional, so a failure here is ignored
    }
}

async function loadLowStock() {
    const box = panel('lowstock');
    box.innerHTML = spinnerHtml();
    try {
        const { count, products: lowStock } = await apiRequest('/products/low-stock');
        setCount('lowStockCount', count);

        box.innerHTML = count === 0
            ? '<p class="empty">All products are above their low-stock level.</p>'
            : `
            <h2>Low-stock alerts</h2>
            <table>
                <thead><tr><th>Product</th><th>In stock</th><th>Alert level</th><th></th></tr></thead>
                <tbody>
                    ${lowStock.map((product) => `
                        <tr>
                            <td>${esc(product.name)}</td>
                            <td><span class="badge badge-low">${product.stockQty} ${esc(product.unit)}</span></td>
                            <td>${product.lowStockThreshold}</td>
                            <td><button class="btn btn-small btn-light" id="restock-${product.id}">Restock</button></td>
                        </tr>`).join('')}
                </tbody>
            </table>`;

        // Restock opens the product form with the latest details, so the admin can raise the stock
        for (const product of lowStock) {
            onClick(`restock-${product.id}`, () => openProductForm(product));
        }
    } catch (error) {
        box.innerHTML = `<p class="empty">${esc(error.message)}</p>`;
    }
}

// ---------- Orders (UC09) ----------

async function loadOrders() {
    const box = panel('orders');
    box.innerHTML = spinnerHtml();
    try {
        const { orders } = await apiRequest('/orders');

        box.innerHTML = orders.length === 0
            ? '<p class="empty">No orders yet.</p>'
            : `
            <h2>Orders</h2>
            <table>
                <thead><tr><th>Invoice</th><th>Restaurant</th><th>Date</th><th>Total</th><th>Status</th><th>Update</th><th></th></tr></thead>
                <tbody>
                    ${orders.map((order) => {
                        const next = NEXT_STATUSES[order.status];
                        return `
                        <tr>
                            <td>INV-${String(order.id).padStart(5, '0')}</td>
                            <td>${esc(order.businessName)}</td>
                            <td>${formatDate(order.createdAt)}</td>
                            <td>${formatMoney(order.totalAmount)}</td>
                            <td><span class="badge badge-${esc(order.status)}">${esc(order.status)}</span></td>
                            <td class="actions">
                                ${next.length === 0 ? '<span class="meta">Final</span>' : next.map((status) => `
                                    <button class="btn btn-small ${status === 'cancelled' ? 'btn-danger' : ''}"
                                            id="status-${order.id}-${status}">${status}</button>`).join('')}
                            </td>
                            <td><a href="invoice.html?id=${order.id}">Invoice</a></td>
                        </tr>`;
                    }).join('')}
                </tbody>
            </table>`;

        // One button for each status the order can move to next
        for (const order of orders) {
            for (const status of NEXT_STATUSES[order.status]) {
                onClick(`status-${order.id}-${status}`, () => changeOrderStatus(order.id, status));
            }
        }
    } catch (error) {
        box.innerHTML = `<p class="empty">${esc(error.message)}</p>`;
    }
}

async function changeOrderStatus(orderId, status) {
    if (status === 'cancelled' && !confirm('Cancel this order and return its stock?')) return;
    try {
        const data = await apiRequest(`/orders/${orderId}/status`, { method: 'PATCH', body: { status } });
        showToast(data.message);
        loadOrders();
        refreshLowStockCount();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ---------- Users (UC11) ----------

async function loadUsers() {
    const box = panel('users');
    box.innerHTML = spinnerHtml();
    try {
        const data = await apiRequest('/users');
        users = data.users;

        box.innerHTML = `
            <div class="toolbar">
                <h2>Users</h2>
                <button class="btn" id="addUserBtn">Add user</button>
            </div>
            <table>
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Phone</th><th></th></tr></thead>
                <tbody>
                    ${users.map((user) => `
                        <tr>
                            <td>${esc(user.businessName)}</td>
                            <td>${esc(user.email)}</td>
                            <td>${esc(user.role)}</td>
                            <td><span class="badge badge-${esc(user.approvalStatus)}">${esc(user.approvalStatus)}</span></td>
                            <td>${esc(user.phone || '-')}</td>
                            <td class="actions">
                                <button class="btn btn-small btn-light" id="edit-user-${user.id}">Edit</button>
                                ${user.id === currentUser.id ? '' : `<button class="btn btn-small btn-danger" id="delete-user-${user.id}">Delete</button>`}
                            </td>
                        </tr>`).join('')}
                </tbody>
            </table>`;

        onClick('addUserBtn', () => openUserForm(null));
        for (const user of users) {
            onClick(`edit-user-${user.id}`, () => openUserForm(user));
            onClick(`delete-user-${user.id}`, () => deleteUser(user.id)); // no button for your own account
        }
    } catch (error) {
        box.innerHTML = `<p class="empty">${esc(error.message)}</p>`;
    }
}

function openUserForm(user) {
    const u = user || { role: 'client', approvalStatus: 'approved' };
    const option = (value, selected) => `<option value="${value}" ${value === selected ? 'selected' : ''}>${value}</option>`;

    openModal(`
        <h2>${user ? 'Edit user' : 'Add user'}</h2>
        <form id="userForm" novalidate>
            <div class="field"><label for="uName">Business name</label><input id="uName" value="${esc(u.businessName || '')}" maxlength="150"></div>
            <div class="field"><label for="uEmail">Email</label><input id="uEmail" type="email" value="${esc(u.email || '')}"></div>
            <div class="form-grid">
                <div class="field"><label for="uRole">Role</label><select id="uRole">${option('client', u.role)}${option('admin', u.role)}</select></div>
                <div class="field"><label for="uStatus">Approval</label><select id="uStatus">${option('pending', u.approvalStatus)}${option('approved', u.approvalStatus)}${option('rejected', u.approvalStatus)}</select></div>
                <div class="field"><label for="uPhone">Phone</label><input id="uPhone" value="${esc(u.phone || '')}" maxlength="30"></div>
                <div class="field"><label for="uAddress">Address</label><input id="uAddress" value="${esc(u.address || '')}" maxlength="255"></div>
            </div>
            <div class="field">
                <label for="uPassword">${user ? 'New password (leave empty to keep the current one)' : 'Password'}</label>
                <input id="uPassword" type="password" autocomplete="new-password">
            </div>
            <button type="submit" class="btn btn-block">Save user</button>
            <p id="userMessage" class="form-message error"></p>
        </form>`);

    document.getElementById('userForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const body = {
            businessName: document.getElementById('uName').value,
            email: document.getElementById('uEmail').value,
            role: document.getElementById('uRole').value,
            approvalStatus: document.getElementById('uStatus').value,
            phone: document.getElementById('uPhone').value,
            address: document.getElementById('uAddress').value
        };
        const password = document.getElementById('uPassword').value;
        if (password) body.password = password;

        try {
            if (user) {
                await apiRequest(`/users/${user.id}`, { method: 'PUT', body });
            } else {
                await apiRequest('/users', { method: 'POST', body });
            }
            closeModal();
            showToast(user ? 'User updated' : 'User added');
            loadUsers();
            loadPending();
        } catch (error) {
            document.getElementById('userMessage').textContent = error.message;
        }
    });
}

async function deleteUser(userId) {
    const user = users.find((u) => u.id === userId);
    if (!confirm(`Delete ${user.businessName}? This cannot be undone.`)) return;
    try {
        await apiRequest(`/users/${userId}`, { method: 'DELETE' });
        showToast('User deleted');
        loadUsers();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ---------- Sales summary (UC06, LEFT JOIN on the server) ----------

async function loadSales() {
    const box = panel('sales');
    box.innerHTML = spinnerHtml();
    try {
        const { summary } = await apiRequest('/products/sales-summary');
        box.innerHTML = `
            <h2>Sales summary</h2>
            <p class="meta">Every product is listed, including products that have never been ordered. Cancelled orders are not counted.</p>
            <table>
                <thead><tr><th>Product</th><th>Orders</th><th>Units sold</th><th>Revenue</th><th>In stock</th></tr></thead>
                <tbody>
                    ${summary.map((row) => `
                        <tr>
                            <td>${esc(row.name)}</td>
                            <td>${row.orderCount}</td>
                            <td>${row.unitsSold} ${esc(row.unit)}</td>
                            <td>${formatMoney(row.revenue)}</td>
                            <td>${row.stockQty}</td>
                        </tr>`).join('')}
                </tbody>
            </table>`;
    } catch (error) {
        box.innerHTML = `<p class="empty">${esc(error.message)}</p>`;
    }
}

async function init() {
    currentUser = await loadCurrentUser('admin');
    if (!currentUser) return;
    refreshLowStockCount();
    showTab('pending');
}

init();
