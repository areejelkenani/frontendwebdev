// login.js
// Sends the email and password to POST /auth/login.
// On success the server sets the HttpOnly authToken cookie; this page never sees the token.

const loginForm = document.getElementById('loginForm');
const message = document.getElementById('message');
const loginBtn = document.getElementById('loginBtn');

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.textContent = '';
    message.className = 'form-message';

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
        message.textContent = 'Please enter your email and password';
        message.classList.add('error');
        return;
    }

    loginBtn.disabled = true;
    try {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: { email, password }
        });
        window.location.href = homePageFor(data.user);
    } catch (error) {
        message.textContent = error.message;
        message.classList.add('error');
    } finally {
        loginBtn.disabled = false;
    }
});
