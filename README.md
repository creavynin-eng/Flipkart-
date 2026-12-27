# QuickBasket — Version 2

A mobile-first, multi-page shopping prototype built with HTML5, CSS3 and Vanilla JavaScript.

## Version 2 fixes
- Fixed mobile horizontal overflow by constraining flex/grid children, search field sizing, image widths and page containers.
- Replaced the small hand-drawn header icon with the supplied transparent circular QuickBasket logo.
- Flattened the entire project: HTML, CSS, JavaScript, product images, demo QR images, logo and all supplied reference screenshots are in this single root folder.
- Updated all image paths for the flat structure.

## Run locally
1. Extract this ZIP.
2. Open a terminal in the extracted folder.
3. Run `python -m http.server 8000`.
4. Visit `http://localhost:8000`.

## Pages
- `index.html` — Product page and size selection
- `details.html` — Product specifications
- `cart.html` — Cart
- `address.html` — Address entry and location assistance
- `checkout.html` — Order summary
- `payment.html` — Test payment interface
- `confirmation.html` — Pending verification
- `receipt.html` — Printable receipt

## Price configuration
- Product: ₹499
- Additional charges: ₹22
- Online total: ₹521
- COD advance: ₹59
- COD balance: ₹462

## Payment mode
This is a frontend prototype. The QR images are non-payable demo assets. The UTR field validates only the 12-digit format and does not verify a bank transaction. Orders remain Pending Verification until manually verified. Use a secure payment-provider backend for live payments.

## Flat project structure
All files are located directly in this folder. There are no `assets/`, `references/`, `css/`, `js/` or other nested project directories.
