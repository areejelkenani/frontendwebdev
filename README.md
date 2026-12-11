# Provisions – Frontend

Provisions is a B2B wholesale food supplier platform. Restaurants register, wait for the supplier's approval, browse a wholesale catalog with minimum order quantities and bulk prices, place orders and view their invoices. The supplier approves restaurants, manages products and stock, sees low-stock alerts, updates order statuses and manages user accounts.

This repository holds the **pages**, written in plain HTML, CSS and JavaScript with no frameworks or build tools. They talk to the API in the [backendwebdev](https://github.com/areejelkenani/backendwebdev) repository.

Module: KH5041CMD – The Internet and Web Technologies · Author: Areej Elkenani

## Pages

| Page | Files | Purpose |
| --- | --- | --- |
| Log in | `login.html`, `login.js` | Log in as a restaurant or the supplier |
| Sign up | `signup.html`, `signup.js` | Register a new restaurant (starts as pending) |
| Catalog | `index.html`, `script.js` | Product cards, cart with bulk-price preview, product details, last viewed product, placing orders |
| My orders | `orders.html`, `orders.js` | A restaurant's order history |
| Invoice | `invoice.html`, `invoice.js` | Itemised invoice with standard or bulk price per line |
| Supplier dashboard | `admin.html`, `admin.js` | Pending clients, products, low stock, orders, users and sales summary |

Shared files: `config.js` (API address), `common.js` (requests, text escaping, navigation bar, toasts and modal) and `style.css` (all styles and animations).

## How it talks to the API

Every request goes through `apiRequest()` in `common.js`, which uses `fetch()` with `credentials: "include"`. The browser then sends the HttpOnly `authToken` cookie that the API set at login. The pages never read or store the token. All text from the API is escaped with `esc()` before it is shown, to prevent cross-site scripting.

## Third-party packages

None. The frontend uses only HTML, CSS and browser JavaScript. VS Code's Live Server extension is used to open the pages during development.

## Running it

1. Start the backend first (see the backendwebdev README). It must be running at `http://127.0.0.1:5000`.
2. Open this folder in VS Code, right-click `login.html` and choose **Open with Live Server**.
3. Make sure the browser address starts with **`http://127.0.0.1:5500`**, not `localhost`. The page and the API must use the same host name for the login cookie to be sent.
4. Log in with the admin account from the backend's `.env`, or create a restaurant account with **Create an account**.

## CSS animations

All animations are plain CSS: staggered fade-in of product cards, hover lift on buttons and cards, a pulsing low-stock badge, a sliding modal, toast messages that slide in and fade out, a loading spinner, and fading tables and tabs.
