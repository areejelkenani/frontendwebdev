// signup.js
// Registers a new restaurant with POST /auth/register.
// The account starts as "pending", so no cookie is set and the user is sent to the login page.
// These checks only help the user; the server repeats every check before saving anything.

const signupForm = document.getElementById('signupForm');
const message = document.getElementById('message');
const signupBtn = document.getElementById('signupBtn');

const passwordRule = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

function showMessage(text, type) {
    message.textContent = text;
    message.className = `form-message ${type}`;
}

signupForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const body = {
        businessName: document.getElementById('businessName').value.trim(),
        email: document.getElementById('email').value.trim(),
        password: document.getElementById('password').value,
        phone: document.getElementById('phone').value.trim(),
        address: document.getElementById('address').value.trim()
    };

    if (!body.businessName || !body.email || !body.password) {
        showMessage('Restaurant name, email and password are required', 'error');
        return;
    }
    if (!passwordRule.test(body.password)) {
        showMessage('Password needs 8+ characters with upper case, lower case, a number and a symbol', 'error');
        return;
    }

    signupBtn.disabled = true;
    try {
        const data = await apiRequest('/auth/register', { method: 'POST', body });
        showMessage(`${data.message}. Taking you to the login page...`, 'success');
        signupForm.reset();
        setTimeout(() => { window.location.href = 'login.html'; }, 2500);
    } catch (error) {
        showMessage(error.message, 'error');
        signupBtn.disabled = false;
    }
});
