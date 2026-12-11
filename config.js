// config.js
// Address of the Provisions API.
// The page (port 5500) and the API (port 5000) must use the same host name, 127.0.0.1,
// so the browser treats them as the same site and sends the SameSite=Strict authToken cookie.
const API_URL = `http://${window.location.hostname}:5000`;
