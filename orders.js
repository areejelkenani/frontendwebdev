// orders.js
// A client's own order history (GET /orders). The server only returns this client's orders.

const ordersTable = document.getElementById('ordersTable');

async function loadOrders() {
    ordersTable.innerHTML = spinnerHtml();
    try {
        const { orders } = await apiRequest('/orders');

        if (orders.length === 0) {
            ordersTable.innerHTML = '<p class="empty">You have not placed any orders yet. <a href="index.html">Browse the catalog</a>.</p>';
            return;
        }

        ordersTable.innerHTML = `
            <table>
                <thead>
                    <tr><th>Invoice</th><th>Date</th><th>Products</th><th>Total</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                    ${orders.map((order) => `
                        <tr>
                            <td>INV-${String(order.id).padStart(5, '0')}</td>
                            <td>${formatDate(order.createdAt)}</td>
                            <td>${order.itemCount}</td>
                            <td>${formatMoney(order.totalAmount)}</td>
                            <td><span class="badge badge-${esc(order.status)}">${esc(order.status)}</span></td>
                            <td><a class="btn btn-small" href="invoice.html?id=${order.id}">View invoice</a></td>
                        </tr>`).join('')}
                </tbody>
            </table>`;
    } catch (error) {
        ordersTable.innerHTML = `<p class="empty">${esc(error.message)}</p>`;
    }
}

async function init() {
    const user = await loadCurrentUser('client');
    if (user) loadOrders();
}

init();
