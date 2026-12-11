// invoice.js
// Shows one invoice from GET /orders/:id/invoice. The order id comes from the address,
// e.g. invoice.html?id=3. The server checks that a client can only open their own invoices.

const invoiceBox = document.getElementById('invoice');

async function loadInvoice(orderId) {
    invoiceBox.innerHTML = spinnerHtml();
    try {
        const { invoice } = await apiRequest(`/orders/${orderId}/invoice`);
        const client = invoice.client;

        invoiceBox.innerHTML = `
            <div class="invoice-head">
                <div>
                    <h1>Invoice</h1>
                    <p><strong>${esc(invoice.invoiceNumber)}</strong></p>
                    <p class="meta">Ordered: ${formatDate(invoice.orderDate)}<br>Last updated: ${formatDate(invoice.lastUpdated)}</p>
                    <span class="badge badge-${esc(invoice.status)}">${esc(invoice.status)}</span>
                </div>
                <div>
                    <p><strong>Supplier</strong><br>Provisions Wholesale</p>
                    <p><strong>Bill to</strong><br>
                        ${esc(client.businessName)}<br>
                        ${esc(client.email)}<br>
                        ${client.phone ? `${esc(client.phone)}<br>` : ''}
                        ${client.address ? esc(client.address) : ''}
                    </p>
                </div>
            </div>

            <table>
                <thead>
                    <tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Price type</th><th>Line total</th></tr>
                </thead>
                <tbody>
                    ${invoice.lines.map((line) => `
                        <tr>
                            <td>${esc(line.productName)}</td>
                            <td>${line.quantity} &times; ${esc(line.unit)}</td>
                            <td>${formatMoney(line.unitPriceApplied)}</td>
                            <td><span class="badge ${line.priceType === 'Bulk price' ? 'badge-approved' : ''}">${esc(line.priceType)}</span></td>
                            <td>${formatMoney(line.lineTotal)}</td>
                        </tr>`).join('')}
                </tbody>
            </table>

            <p class="invoice-total">Total: ${formatMoney(invoice.totalAmount)}</p>`;
    } catch (error) {
        invoiceBox.innerHTML = `<p class="empty">${esc(error.message)}</p>`;
    }
}

async function init() {
    const user = await loadCurrentUser();
    if (!user) return;

    if (user.role === 'admin') {
        document.getElementById('backLink').href = 'admin.html';
    }

    const orderId = Number(new URLSearchParams(window.location.search).get('id'));
    if (!Number.isInteger(orderId) || orderId <= 0) {
        invoiceBox.innerHTML = '<p class="empty">No invoice selected.</p>';
        return;
    }
    loadInvoice(orderId);
}

init();
