'use strict';

const PRODUCT = Object.freeze({
  id: 'QB-JKT-001',
  name: 'MTO Men Solid Casual Jacket',
  price: 499,
  mrp: 999,
  image: 'jacket-model.jpg',
  thumbnail: 'jacket-thumb.jpg'
});

const FEES = Object.freeze({
  taxesAndPlatform: 22,
  codAdvance: 59
});

// QuickBasket UPI payment destination
const UPI_ID = 'mallikabdurrahman37@oksbi';
const UPI_PAYEE_NAME = 'QuickBasket';

const STORAGE = Object.freeze({
  cart: 'qb_cart_v1',
  addresses: 'qb_addresses_v1',
  activeAddress: 'qb_active_address_v1',
  paymentMethod: 'qb_payment_method_v1',
  currentOrder: 'qb_current_order_v1',
  orderHistory: 'qb_order_history_v1',
  selectedSize: 'qb_selected_size_v1'
});

const money = value =>
  `₹${Number(value || 0).toLocaleString('en-IN')}`;

const readJSON = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const writeJSON = (key, value) =>
  localStorage.setItem(key, JSON.stringify(value));

const getCart = () => readJSON(STORAGE.cart, null);
const getAddress = () => readJSON(STORAGE.activeAddress, null);
const getAddresses = () => readJSON(STORAGE.addresses, []);
const getOrder = () => readJSON(STORAGE.currentOrder, null);
const getTotal = qty =>
  PRODUCT.price * qty + FEES.taxesAndPlatform;

const qs = selector => document.querySelector(selector);
const qsa = selector =>
  Array.from(document.querySelectorAll(selector));

function updateCartCount() {
  const cart = getCart();

  qsa('[data-cart-count]').forEach(el => {
    el.textContent = cart ? cart.qty : 0;
  });
}

let toastTimer;

function showToast(message) {
  const toast = qs('[data-toast]') || createToast();

  toast.textContent = message;
  toast.classList.add('show');

  clearTimeout(toastTimer);

  toastTimer = setTimeout(
    () => toast.classList.remove('show'),
    2500
  );
}

function createToast() {
  const node = document.createElement('div');

  node.className = 'toast';
  node.setAttribute('role', 'status');
  node.setAttribute('aria-live', 'polite');

  document.body.appendChild(node);

  return node;
}

function saveCart(size, qty = 1) {
  writeJSON(STORAGE.cart, {
    productId: PRODUCT.id,
    size,
    qty: Math.min(10, Math.max(1, qty))
  });

  localStorage.setItem(STORAGE.selectedSize, size);
  updateCartCount();
}

function redirectToAddress() {
  const cart = getCart();

  if (!cart) {
    showToast('Please add the product to your cart first.');
    return;
  }

  window.location.href = 'address.html';
}

// Product page
function initProductPage() {
  let selected =
    localStorage.getItem(STORAGE.selectedSize) || 'L';

  const modal = qs('[data-size-modal]');
  let pendingAction = 'cart';

  const syncSizes = () => {
    qsa('[data-size]').forEach(btn => {
      btn.classList.toggle(
        'selected',
        btn.dataset.size === selected
      );
    });

    qsa('[data-sheet-size]').forEach(btn => {
      btn.classList.toggle(
        'selected',
        btn.dataset.sheetSize === selected
      );
    });

    const note = qs('[data-size-note]');

    if (note) {
      note.textContent = `Size ${selected} selected`;
    }
  };

  const openSheet = action => {
    pendingAction = action;

    if (modal) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
    }
  };

  const closeSheet = () => {
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
    }
  };

  qsa('[data-size]').forEach(btn => {
    btn.addEventListener('click', () => {
      selected = btn.dataset.size;
      syncSizes();
      localStorage.setItem(STORAGE.selectedSize, selected);
    });
  });

  qsa('[data-sheet-size]').forEach(btn => {
    btn.addEventListener('click', () => {
      selected = btn.dataset.sheetSize;
      syncSizes();
    });
  });

  qsa('[data-close-size]').forEach(btn =>
    btn.addEventListener('click', closeSheet)
  );

  if (modal) {
    modal.addEventListener('click', e => {
      if (e.target === modal) closeSheet();
    });
  }

  qsa('[data-confirm-size]').forEach(btn => {
    btn.addEventListener('click', () => {
      localStorage.setItem(STORAGE.selectedSize, selected);
      closeSheet();

      if (pendingAction === 'buy') {
        saveCart(selected);
        redirectToAddress();
      } else {
        saveCart(selected);
        window.location.href = 'cart.html';
      }
    });
  });

  qsa('[data-add-cart]').forEach(btn =>
    btn.addEventListener('click', () => openSheet('cart'))
  );

  qsa('[data-buy-now]').forEach(btn =>
    btn.addEventListener('click', () => openSheet('buy'))
  );

  qsa('[data-size-chart]').forEach(btn =>
    btn.addEventListener('click', showSizeGuide)
  );

  qsa('[data-wishlist]').forEach(btn => {
    btn.addEventListener('click', () => {
      const active = btn.classList.toggle('active');

      showToast(
        active
          ? 'Added to your wishlist.'
          : 'Removed from your wishlist.'
      );
    });
  });

  qsa('[data-share]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const productName = btn.dataset.shareName || document.title.split('|')[0].trim();
      const storeName = btn.dataset.shareStore || 'FlipKart';
      const shareText = `Take a look at this ${productName} on ${storeName}`;
      const shareUrl = location.href;

      if (navigator.share) {
        try {
          await navigator.share({ title: productName, text: shareText, url: shareUrl });
        } catch (err) {
          if (err && err.name !== 'AbortError') {
            showToast('Could not share right now.');
          }
        }
        return;
      }

      const fallbackText = `${shareText}\n${shareUrl}`;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(fallbackText);
          showToast('Link copied to clipboard!');
          return;
        } catch (err) {
          /* fall through to prompt below */
        }
      }

      window.prompt('Copy this link to share:', fallbackText);
    });
  });

  syncSizes();
  updateCartCount();
}

function showSizeGuide() {
  const overlay = document.createElement('div');

  overlay.className = 'modal-backdrop open';

  overlay.innerHTML = `
    <section class="bottom-sheet size-guide"
      role="dialog" aria-modal="true">

      <div class="sheet-handle"></div>

      <button class="sheet-close"
        type="button" aria-label="Close">×</button>

      <h2>Size Chart</h2>

      <p class="muted">
        Approximate body measurements in inches.
      </p>

      <div class="table-scroll">
        <table class="simple-table">
          <thead>
            <tr>
              <th>Size</th>
              <th>Chest</th>
              <th>Shoulder</th>
              <th>Length</th>
            </tr>
          </thead>

          <tbody>
            <tr><td>S</td><td>38</td><td>17</td><td>25</td></tr>
            <tr><td>M</td><td>40</td><td>18</td><td>26</td></tr>
            <tr><td>L</td><td>42</td><td>19</td><td>27</td></tr>
            <tr><td>XL</td><td>44</td><td>20</td><td>28</td></tr>
            <tr><td>XXL</td><td>46</td><td>21</td><td>29</td></tr>
          </tbody>
        </table>
      </div>

      <p class="muted" style="font-size:10px">
        Measurements are illustrative for this prototype.
      </p>

    </section>
  `;

  document.body.appendChild(overlay);

  overlay.addEventListener('click', e => {
    if (
      e.target === overlay ||
      e.target.closest('.sheet-close')
    ) {
      overlay.remove();
    }
  });
}

// Cart page
function initCartPage() {
  const root = qs('#cart-content');

  if (!root) return;

  const render = () => {
    const cart = getCart();

    if (!cart || cart.qty < 1) {
      root.innerHTML = `
        <section class="empty-state">
          <div class="empty-icon">🛒</div>
          <h2>Your cart is empty</h2>
          <p>Looks like you haven't added anything yet.</p>
          <a class="button button-yellow"
            href="index.html">Continue Shopping</a>
        </section>
      `;

      updateCartCount();
      return;
    }

    const subtotal = PRODUCT.price * cart.qty;
    const fees = FEES.taxesAndPlatform;

    root.innerHTML = `
      <section class="card cart-card">

        <img class="cart-thumb"
          src="${PRODUCT.thumbnail}"
          alt="Black casual jacket">

        <div class="cart-item-main">

          <h2>${PRODUCT.name}</h2>

          <p class="cart-meta">
            Colour: Black · Size:
            <strong>${escapeHTML(cart.size)}</strong>
          </p>

          <p class="cart-meta">
            Seller: QuickBasket Fashion
          </p>

          <div class="cart-price">
            ${money(PRODUCT.price)}
            <span class="old-price">${money(PRODUCT.mrp)}</span>
          </div>

          <div class="cart-controls">

            <div class="qty-control">
              <button type="button" data-qty="minus">−</button>
              <span>${cart.qty}</span>
              <button type="button" data-qty="plus">+</button>
            </div>

            <button class="remove-link"
              type="button" data-remove>Remove</button>

          </div>
        </div>
      </section>

      <section class="card cart-summary">

        <h2 class="card-title">Price Details</h2>

        <div class="price-line">
          <span>Price (${cart.qty} item${cart.qty > 1 ? 's' : ''})</span>
          <strong>${money(subtotal)}</strong>
        </div>

        <div class="price-line">
          <span>Taxes &amp; platform charges</span>
          <strong>${money(fees)}</strong>
        </div>

        <div class="price-line">
          <span>Delivery</span>
          <strong class="green-text">FREE</strong>
        </div>

        <div class="price-line total">
          <span>Total Amount</span>
          <strong>${money(subtotal + fees)}</strong>
        </div>

        <div class="savings-note">
          You save ${money((PRODUCT.mrp - PRODUCT.price) * cart.qty)}
          on this order.
        </div>

      </section>

      <div class="cart-footer-actions">
        <a class="button button-light" href="index.html">
          Continue Shopping
        </a>

        <a class="button button-yellow" href="address.html">
          Continue
        </a>
      </div>
    `;

    updateCartCount();
  };

  root.addEventListener('click', e => {
    const action = e.target.closest('[data-qty], [data-remove]');

    if (!action) return;

    const cart = getCart();

    if (!cart) return;

    if (action.hasAttribute('data-remove')) {
      localStorage.removeItem(STORAGE.cart);
      render();
      return;
    }

    if (action.dataset.qty === 'minus') {
      cart.qty = Math.max(1, cart.qty - 1);
    }

    if (action.dataset.qty === 'plus') {
      cart.qty = Math.min(10, cart.qty + 1);
    }

    writeJSON(STORAGE.cart, cart);
    render();
  });

  render();
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

// Address form and location assistance
function initAddressPage() {
  const form = qs('#address-form');

  if (!form) return;

  const error = qs('#address-error');
  const status = qs('[data-location-status]');
  const savedArea = qs('#saved-addresses');

  const fields = [
    'name', 'phone', 'pincode', 'line1',
    'area', 'landmark', 'city', 'state'
  ];

  const renderSaved = () => {
    const addresses = getAddresses();

    if (!addresses.length || !savedArea) return;

    savedArea.hidden = false;

    savedArea.innerHTML =
      `<h2>Saved addresses</h2>` +
      addresses.map((a, i) => `
        <label class="saved-address">

          <input type="radio"
            name="saved-address"
            value="${escapeHTML(a.id)}"
            ${getAddress()?.id === a.id ? 'checked' : ''}>

          <div>
            <strong>
              ${escapeHTML(a.name)} · ${escapeHTML(a.type || 'Home')}
            </strong>

            ${escapeHTML(a.line1)},
            ${escapeHTML(a.area)},
            ${escapeHTML(a.city)},
            ${escapeHTML(a.state)} -
            ${escapeHTML(a.pincode)}

            <br>
            +91 ${escapeHTML(a.phone)}
          </div>

          <button class="change-link"
            type="button"
            data-edit-address="${escapeHTML(a.id)}">
            Edit
          </button>

        </label>
      `).join('') +

      `
        <div class="cart-footer-actions">

          <button class="button button-light"
            type="button" data-add-address>
            ＋ Add New Address
          </button>

          <button class="button button-yellow"
            type="button" data-use-saved>
            Use Selected Address
          </button>

        </div>
      `;
  };

  function fillForm(address) {
    if (!address) return;

    fields.forEach(key => {
      if (form.elements[key]) {
        form.elements[key].value = address[key] || '';
      }
    });

    const typeInput = form.querySelector(
      `input[name="type"][value="${CSS.escape(address.type || 'Home')}"]`
    );

    if (typeInput) typeInput.checked = true;
  }

  renderSaved();

  let active = getAddress();

  if (active) fillForm(active);

  savedArea?.addEventListener('click', e => {
    const addNew = e.target.closest('[data-add-address]');

    if (addNew) {
      active = null;
      form.reset();
      status.textContent =
        'Enter details for a new delivery address.';
      return;
    }

    const edit = e.target.closest('[data-edit-address]');

    if (edit) {
      const address = getAddresses().find(
        a => a.id === edit.dataset.editAddress
      );

      active = address || null;
      fillForm(address);

      status.textContent = 'Editing saved address.';
      return;
    }

    if (e.target.closest('[data-use-saved]')) {
      const selected = savedArea.querySelector(
        'input[name="saved-address"]:checked'
      );

      const address = getAddresses().find(
        a => a.id === selected?.value
      );

      if (!address) {
        status.textContent = 'Select a saved address first.';
        return;
      }

      writeJSON(STORAGE.activeAddress, address);
      window.location.href = 'checkout.html';
    }
  });

  qs('[data-use-location]')?.addEventListener('click', () => {
    status.textContent = 'Requesting location permission…';

    if (!navigator.geolocation) {
      status.textContent =
        'Location is not supported by this browser. Please enter the address manually.';
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async position => {
        const { latitude, longitude } = position.coords;

        status.textContent =
          'Location captured. Looking up the nearby address…';

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
            { headers: { 'Accept': 'application/json' } }
          );

          if (!response.ok) {
            throw new Error('Geocoding unavailable');
          }

          const result = await response.json();
          const a = result.address || {};

          const set = (key, value) => {
            if (form.elements[key] && value) {
              form.elements[key].value = value;
            }
          };

          set(
            'line1',
            [a.house_number, a.building, a.road]
              .filter(Boolean).join(', ')
          );

          set(
            'area',
            [a.neighbourhood, a.suburb, a.village, a.residential]
              .filter(Boolean).slice(0, 2).join(', ')
          );

          set(
            'city',
            a.city || a.town || a.city_district || a.village || a.county
          );

          set('state', a.state);
          set('pincode', a.postcode);

          status.textContent =
            'Nearby address details filled where available. Please review and complete every required field.';

        } catch {
          status.textContent =
            `Location captured (${latitude.toFixed(5)}, ${longitude.toFixed(5)}). Please enter the postal address manually.`;
        }
      },

      err => {
        const messages = {
          1: 'Location permission was denied. Enter your address manually.',
          2: 'Your location could not be determined. Enter your address manually.',
          3: 'Location request timed out. Try again or enter your address manually.'
        };

        status.textContent =
          messages[err.code] ||
          'Unable to get location. Enter your address manually.';
      },

      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000
      }
    );
  });

  form.addEventListener('submit', e => {
    e.preventDefault();

    error.textContent = '';

    qsa('.field input').forEach(input =>
      input.classList.remove('invalid')
    );

    const data = Object.fromEntries(
      new FormData(form).entries()
    );

    const validations = [
      ['name', data.name?.trim().length >= 2,
        'Enter the recipient’s full name.'],

      ['phone', /^[6-9]\d{9}$/.test(data.phone || ''),
        'Enter a valid 10-digit Indian mobile number.'],

      ['pincode', /^\d{6}$/.test(data.pincode || ''),
        'Enter a valid 6-digit PIN code.'],

      ['line1', !!data.line1?.trim(),
        'Enter the house, flat or building details.'],

      ['area', !!data.area?.trim(),
        'Enter the street or area.'],

      ['city', !!data.city?.trim(),
        'Enter the city.'],

      ['state', !!data.state?.trim(),
        'Enter the state.']
    ];

    const failed = validations.find(
      ([key, valid]) => !valid
    );

    if (failed) {
      const input = form.elements[failed[0]];

      input?.classList.add('invalid');
      input?.focus();

      error.textContent = failed[2];
      return;
    }

    const address = {
      id: active?.id || `ADDR-${Date.now()}`,
      ...data,

      name: data.name.trim(),
      line1: data.line1.trim(),
      area: data.area.trim(),
      city: data.city.trim(),
      state: data.state.trim(),
      phone: data.phone.trim(),
      pincode: data.pincode.trim(),

      type: data.type || 'Home'
    };

    const list = getAddresses();

    const index = list.findIndex(
      a => a.id === address.id
    );

    if (data.default === 'on') {
      if (index >= 0) {
        list[index] = address;
      } else {
        list.push(address);
      }

      writeJSON(STORAGE.addresses, list);

    } else if (index >= 0) {
      list.splice(index, 1);
      writeJSON(STORAGE.addresses, list);
    }

    writeJSON(STORAGE.activeAddress, address);

    window.location.href = 'checkout.html';
  });
}

// Checkout page
function initCheckoutPage() {
  const root = qs('#checkout-content');

  if (!root) return;

  const cart = getCart();
  const address = getAddress();

  if (!cart) {
    window.location.replace('cart.html');
    return;
  }

  if (!address) {
    window.location.replace('address.html');
    return;
  }

  const subtotal = PRODUCT.price * cart.qty;
  const total = getTotal(cart.qty);

  root.innerHTML = `
    <div class="summary-grid">

      <div class="summary-main">

        <section class="card address-summary">

          <div class="address-summary-head">
            <h2>Delivering to</h2>
            <a class="change-link" href="address.html">Change</a>
          </div>

          <p>
            <strong>
              ${escapeHTML(address.name)} · +91 ${escapeHTML(address.phone)}
            </strong>
            <br>
            ${escapeHTML(address.line1)},
            ${escapeHTML(address.area)}
            ${address.landmark ? ', ' + escapeHTML(address.landmark) : ''}
            <br>
            ${escapeHTML(address.city)},
            ${escapeHTML(address.state)} -
            ${escapeHTML(address.pincode)}
            <br>
            <span class="muted">
              ${escapeHTML(address.type || 'Home')}
            </span>
          </p>

        </section>

        <section class="card">

          <div class="summary-product">

            <img src="${PRODUCT.thumbnail}"
              alt="Black casual jacket">

            <div>
              <h3>${PRODUCT.name}</h3>
              <p>Colour: Black · Size: ${escapeHTML(cart.size)}</p>
              <p>Seller: QuickBasket Fashion</p>
              <strong>${money(PRODUCT.price)} × ${cart.qty}</strong>
            </div>

          </div>

        </section>

        <section class="card payment-select-card">

          <h2 class="card-title">Select Payment Method</h2>

          <label class="payment-option selected">

            <input type="radio"
              name="payment-method"
              value="online" checked>

            <span class="payment-option-content">
              <strong>Online Payment</strong>
              <span>
                Pay the full order amount now using the payment flow.
              </span>
            </span>

            <span class="payment-option-price">
              ${money(total)}
            </span>

          </label>

          <label class="payment-option">

            <input type="radio"
              name="payment-method"
              value="cod">

            <span class="payment-option-content">
              <strong>Cash on Delivery</strong>
              <span>
                Pay an advance now. Remaining amount is payable at delivery.
              </span>
            </span>

            <span class="payment-option-price">
              ${money(FEES.codAdvance)} now
            </span>

          </label>

          <div class="payment-note" data-method-note>
            Online payment: ${money(total)} is due now.
            This prototype does not transfer real money.
          </div>

        </section>

      </div>

      <aside class="card cart-summary summary-side">

        <h2 class="card-title">Price Details</h2>

        <div class="price-line">
          <span>Price (${cart.qty} item${cart.qty > 1 ? 's' : ''})</span>
          <strong>${money(subtotal)}</strong>
        </div>

        <div class="price-line">
          <span>Taxes &amp; platform charges</span>
          <strong>${money(FEES.taxesAndPlatform)}</strong>
        </div>

        <div class="price-line">
          <span>Delivery</span>
          <strong class="green-text">FREE</strong>
        </div>

        <div class="price-line total">
          <span>Total Amount</span>
          <strong>${money(total)}</strong>
        </div>

        <div class="savings-note">
          You save ${money((PRODUCT.mrp - PRODUCT.price) * cart.qty)}
          on this order.
        </div>

        <button class="button button-yellow full-width checkout-continue"
          type="button" data-to-payment>
          Continue
        </button>

      </aside>
    </div>
  `;

  const updatePaymentChoice = () => {
    const method =
      root.querySelector('input[name="payment-method"]:checked')?.value ||
      'online';

    qsa('.payment-option').forEach(label => {
      label.classList.toggle(
        'selected',
        label.querySelector('input').checked
      );
    });

    const note = qs('[data-method-note]');

    if (note) {
      note.textContent =
        method === 'cod'
          ? `COD: ${money(FEES.codAdvance)} advance is due now; ${money(total - FEES.codAdvance)} is payable at delivery.`
          : `Online payment: ${money(total)} is due now. This prototype does not transfer real money.`;
    }

    localStorage.setItem(STORAGE.paymentMethod, method);
  };

  root.querySelectorAll('input[name="payment-method"]')
    .forEach(input =>
      input.addEventListener('change', updatePaymentChoice)
    );

  qs('[data-to-payment]')?.addEventListener('click', () => {
    updatePaymentChoice();
    window.location.href = 'payment.html';
  });

  updatePaymentChoice();
}

// Payment page
function initPaymentPage() {
  const root = qs('#payment-content');

  if (!root) return;

  const cart = getCart();
  const address = getAddress();

  if (!cart || !address) {
    window.location.replace(
      cart ? 'address.html' : 'cart.html'
    );
    return;
  }

  const method =
    localStorage.getItem(STORAGE.paymentMethod) === 'cod'
      ? 'cod'
      : 'online';

  const orderTotal = getTotal(cart.qty);

  const dueNow =
    method === 'cod'
      ? FEES.codAdvance
      : orderTotal;

  const balance = orderTotal - dueNow;

  const qr =
    method === 'cod'
      ? 'demo-qr-59.png'
      : 'demo-qr-521.png';

  root.innerHTML = `
    <div class="payment-panel">

      <section class="card payment-main-card">

        <h2>
          ${method === 'cod' ? 'COD Advance Payment' : 'Online Payment'}
        </h2>

        <p>
          ${method === 'cod'
            ? 'Pay the advance amount now. The balance will be collected at delivery.'
            : 'Review the amount below and continue to place your order.'}
        </p>

        <div class="qr-area">

          <img src="${qr}"
            alt="QuickBasket payment QR placeholder for ${money(dueNow)}">

          <div class="qr-info">

            <strong>Payment QR</strong>

            <div class="payment-amount">
              ${money(dueNow)}
            </div>

            <p>
              ${method === 'cod'
                ? `${money(balance)} remains payable at delivery.`
                : 'Full order amount is due now.'}
            </p>

            <p>
              Payment method:
              ${method === 'cod'
                ? 'Cash on Delivery advance'
                : 'Online payment'}
            </p>

          </div>
        </div>

        <div class="timer-block">

          <strong>Secure Payment</strong>

          <p>
            Continue to proceed with your order.
            The payment reference field will become available after 75 seconds.
          </p>

          <button class="button button-yellow full-width"
            type="button" data-start-test>
            Payment Now
          </button>

          <div class="timer-count" data-timer hidden>
            01:15
          </div>

          <p data-timer-copy class="muted" hidden>
            Reference entry unlocks when the timer ends.
          </p>

        </div>

        <div class="utr-panel" data-utr-panel hidden>

          <h3>Payment Reference</h3>

          <p>
            Paste your 12-digit UTR reference below.
            Typing is disabled. The reference will be checked manually
            before the order is confirmed.
          </p>

          <div class="utr-input-wrap">

            <input type="text"
              readonly
              inputmode="none"
              autocomplete="off"
              placeholder="Paste 12-digit UTR reference"
              maxlength="12"
              data-utr-input
              aria-label="Paste-only 12-digit UTR reference">

            <button type="button" data-paste>
              Paste
            </button>

          </div>

          <div class="utr-help" data-utr-help>
            Paste your UTR here. Your order will remain pending verification
            until the payment is checked.
          </div>

          <div class="form-error"
            data-utr-error role="alert"></div>

          <button class="button button-yellow full-width"
            type="button" data-submit-order>
            Submit Order
          </button>

        </div>

      </section>

      <aside class="card payment-total-card">

        <h2 class="card-title">Payment Summary</h2>

        <div class="price-line">
          <span>Product (${cart.qty})</span>
          <strong>${money(PRODUCT.price * cart.qty)}</strong>
        </div>

        <div class="price-line">
          <span>Taxes &amp; platform charges</span>
          <strong>${money(FEES.taxesAndPlatform)}</strong>
        </div>

        <div class="price-line">
          <span>Order total</span>
          <strong>${money(orderTotal)}</strong>
        </div>

        <div class="price-line total">
          <span>Pay now</span>
          <strong>${money(dueNow)}</strong>
        </div>

        ${method === 'cod'
          ? `
            <div class="price-line">
              <span>Pay at delivery</span>
              <strong>${money(balance)}</strong>
            </div>
          `
          : ''}

        <div class="payment-note">
          Order status will be
          <strong>Pending Verification</strong>
          after submission. A real payment gateway and
          server-side verification are required before accepting live payments.
        </div>

        <a class="change-link" href="checkout.html">
          Change payment method
        </a>

      </aside>

    </div>
  `;

  const startButton = qs('[data-start-test]');
  const timerEl = qs('[data-timer]');
  const timerCopy = qs('[data-timer-copy]');
  const panel = qs('[data-utr-panel]');

  const key = 'qb_test_payment_started_at';

  let tick;

  const started = Number(
    sessionStorage.getItem(key) || 0
  );

  if (started) runTimer(started);

  startButton?.addEventListener('click', () => {
    const now = Date.now();

    // Start the reference-entry countdown before switching to the UPI app.
    sessionStorage.setItem(key, String(now));
    startButton.hidden = true;
    runTimer(now);

    const upiParams = new URLSearchParams({
      pa: UPI_ID,
      pn: UPI_PAYEE_NAME,
      am: Number(dueNow).toFixed(2),
      cu: 'INR',
      tn: `QuickBasket Order - ${method === 'cod' ? 'COD Advance' : 'Online Payment'}`
    });

    // Android/iOS devices with UPI apps can handle this standard UPI intent.
    window.location.href = `upi://pay?${upiParams.toString()}`;
  });

  function runTimer(startTime) {
    startButton.hidden = true;
    timerEl.hidden = false;
    timerCopy.hidden = false;

    const update = () => {
      const remaining = Math.max(
        0,
        75 - Math.floor((Date.now() - startTime) / 1000)
      );

      timerEl.textContent =
        `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;

      if (remaining <= 0) {
        clearInterval(tick);

        timerEl.textContent = 'Ready';

        timerCopy.textContent =
          'You can now paste your UTR reference.';

        panel.hidden = false;

        panel.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest'
        });
      }
    };

    update();

    clearInterval(tick);

    tick = setInterval(update, 400);
  }

  const utrInput = qs('[data-utr-input]');
  const utrError = qs('[data-utr-error]');
  const utrHelp = qs('[data-utr-help]');

  const acceptPasted = value => {
    const digits = String(value || '').replace(/\s+/g, '');

    if (!/^\d{12}$/.test(digits)) {
      utrError.textContent =
        'Please paste exactly 12 numeric digits.';
      return false;
    }

    utrInput.value = digits;
    utrError.textContent = '';

    utrHelp.textContent =
      '12-digit format accepted. Bank payment is not verified.';

    return true;
  };

  utrInput?.addEventListener('paste', e => {
    e.preventDefault();

    const text =
      e.clipboardData?.getData('text') || '';

    acceptPasted(text);
  });

  qs('[data-paste]')?.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();

      if (!text) {
        utrHelp.textContent =
          'Clipboard is empty. Copy your 12-digit UTR reference first.';
        return;
      }

      acceptPasted(text);

    } catch {
      utrHelp.textContent =
        'Clipboard access was blocked. Focus the field and use your device Paste command; typing remains disabled.';

      utrInput.focus();
    }
  });

  qs('[data-submit-order]')?.addEventListener('click', () => {
    if (panel.hidden) return;

    const reference = utrInput.value;

    if (!/^\d{12}$/.test(reference)) {
      utrError.textContent =
        'Paste a valid 12-digit UTR reference to continue.';
      return;
    }

    const orderId =
      `QB${new Date().toISOString().slice(2, 10).replaceAll('-', '')}${String(Math.floor(1000 + Math.random() * 9000))}`;

    const order = {
      id: orderId,
      createdAt: new Date().toISOString(),
      product: { ...PRODUCT },
      size: cart.size,
      qty: cart.qty,
      address,
      method,
      subtotal: PRODUCT.price * cart.qty,
      fees: FEES.taxesAndPlatform,
      total: orderTotal,
      paidNow: dueNow,
      balanceDue: balance,
      testReference: reference,
      paymentStatus: 'Pending Verification',
      orderStatus: 'Order submitted',
      demoMode: true
    };

    writeJSON(STORAGE.currentOrder, order);

    const history = readJSON(STORAGE.orderHistory, []);

    history.unshift(order);

    writeJSON(STORAGE.orderHistory, history);

    localStorage.removeItem(STORAGE.cart);
    sessionStorage.removeItem(key);

    updateCartCount();

    window.location.href = 'confirmation.html';
  });
}

// Confirmation page
function initConfirmationPage() {
  const root = qs('#confirmation-content');

  if (!root) return;

  const order = getOrder();

  if (!order) {
    root.innerHTML = `
      <section class="empty-state">
        <h2>No recent order found</h2>
        <p>Start from the product page to preview the checkout flow.</p>
        <a class="button button-yellow" href="index.html">
          Go to Product
        </a>
      </section>
    `;
    return;
  }

  root.innerHTML = `
    <div class="breadcrumbs">
      <a href="index.html">Home</a>
      <span>›</span>
      <span>Order submitted</span>
    </div>

    <section class="order-status-card">

      <div class="status-icon">◷</div>

      <h1>Your order is submitted</h1>

      <p>
        Thank you. Your order details have been saved in this browser
        and are currently awaiting verification. The payment reference
        is only format-checked; it is not verified with a bank or payment provider.
      </p>

      <span class="pending-badge">PENDING VERIFICATION</span>

      <div class="order-reference">
        <span>Order Reference</span>
        <strong>${escapeHTML(order.id)}</strong>
      </div>

      <div class="confirmation-info">

        <div class="price-line">
          <span>Product</span>
          <strong>${escapeHTML(order.product.name)}</strong>
        </div>

        <div class="price-line">
          <span>Payment method</span>
          <strong>
            ${order.method === 'cod'
              ? 'Cash on Delivery'
              : 'Online Payment'} · Test mode
          </strong>
        </div>

        <div class="price-line">
          <span>Amount submitted</span>
          <strong>${money(order.paidNow)}</strong>
        </div>

        ${order.balanceDue
          ? `
            <div class="price-line">
              <span>Remaining at delivery</span>
              <strong>${money(order.balanceDue)}</strong>
            </div>
          `
          : ''}

        <div class="price-line">
          <span>Registered mobile</span>
          <strong>+91 ${escapeHTML(order.address.phone)}</strong>
        </div>

        <div class="price-line">
          <span>Delivery address</span>
          <strong>
            ${escapeHTML(order.address.city)},
            ${escapeHTML(order.address.state)} -
            ${escapeHTML(order.address.pincode)}
          </strong>
        </div>

      </div>

      <div class="confirmation-actions">

        <a class="button button-yellow" href="receipt.html">
          View Receipt
        </a>

        <a class="button button-light" href="index.html">
          Continue Shopping
        </a>

      </div>

    </section>
  `;
}

// Receipt page
function initReceiptPage() {
  const root = qs('#receipt-content');

  if (!root) return;

  const order = getOrder();

  if (!order) {
    root.innerHTML = `
      <section class="empty-state">
        <h2>Receipt not available</h2>
        <p>No order has been submitted in this browser yet.</p>
        <a class="button button-yellow" href="index.html">
          Go to Product
        </a>
      </section>
    `;
    return;
  }

  const date = new Date(order.createdAt).toLocaleString(
    'en-IN',
    {
      dateStyle: 'medium',
      timeStyle: 'short'
    }
  );

  root.innerHTML = `
    <div class="breadcrumbs no-print">
      <a href="confirmation.html">Order submitted</a>
      <span>›</span>
      <span>Receipt</span>
    </div>

    <div class="receipt-actions no-print">

      <a class="button button-light" href="confirmation.html">
        Back
      </a>

      <button class="button button-yellow"
        type="button" data-print>
        Print / Save as PDF
      </button>

    </div>

    <section class="receipt-card">

      <div class="receipt-head">

        <div>
          <h1>QuickBasket</h1>
          <p>Order receipt · Prototype record</p>
        </div>

        <div class="receipt-id">
          Order ID
          <strong>${escapeHTML(order.id)}</strong>
          <span>${escapeHTML(date)}</span>
          <span class="receipt-status">
            PENDING VERIFICATION
          </span>
        </div>

      </div>

      <div class="receipt-columns">

        <section class="receipt-section">

          <h2>DELIVERY TO</h2>

          <p>
            <strong>${escapeHTML(order.address.name)}</strong>
            <br>
            +91 ${escapeHTML(order.address.phone)}
            <br>
            ${escapeHTML(order.address.line1)},
            ${escapeHTML(order.address.area)}
            ${order.address.landmark
              ? ', ' + escapeHTML(order.address.landmark)
              : ''}
            <br>
            ${escapeHTML(order.address.city)},
            ${escapeHTML(order.address.state)} -
            ${escapeHTML(order.address.pincode)}
            <br>
            ${escapeHTML(order.address.type || 'Home')}
          </p>

        </section>

        <section class="receipt-section">

          <h2>PAYMENT DETAILS</h2>

          <p>
            <strong>
              ${order.method === 'cod'
                ? 'Cash on Delivery · Test mode'
                : 'Online Payment · Test mode'}
            </strong>
            <br>
            Reference format: 12 digits accepted
            <br>
            Payment status: Pending Verification
            <br>
            Reference: ${escapeHTML(order.testReference)}
          </p>

        </section>

      </div>

      <div class="receipt-product">

        <img src="${PRODUCT.thumbnail}"
          alt="Black casual jacket">

        <div>
          <h3>${escapeHTML(order.product.name)}</h3>
          <p>Colour: Black · Size: ${escapeHTML(order.size)}</p>
          <p>Quantity: ${order.qty}</p>
          <p>Seller: QuickBasket Fashion</p>
          <strong>${money(order.subtotal)}</strong>
        </div>

      </div>

      <div class="receipt-total">

        <div class="price-line">
          <span>Product price</span>
          <strong>${money(order.subtotal)}</strong>
        </div>

        <div class="price-line">
          <span>Taxes &amp; platform charges</span>
          <strong>${money(order.fees)}</strong>
        </div>

        <div class="price-line">
          <span>Delivery</span>
          <strong>FREE</strong>
        </div>

        <div class="price-line total">
          <span>Order total</span>
          <strong>${money(order.total)}</strong>
        </div>

        <div class="price-line">
          <span>Submitted in test flow</span>
          <strong>${money(order.paidNow)}</strong>
        </div>

        ${order.balanceDue
          ? `
            <div class="price-line">
              <span>Balance due at delivery</span>
              <strong>${money(order.balanceDue)}</strong>
            </div>
          `
          : ''}

      </div>

    </section>

    <p class="muted" style="font-size:10px;margin:12px 2px">
      This is a local prototype receipt.
      It is not proof of payment or a tax invoice.
      No payment was processed by this website.
    </p>
  `;

  qs('[data-print]')?.addEventListener(
    'click',
    () => window.print()
  );
}

// Product details page
function initDetailsPage() {
  qsa('[data-details-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.detailsTab;

      qsa('[data-details-tab]').forEach(t => {
        t.classList.toggle('active', t === tab);
      });

      qsa('[data-details-panel]').forEach(panel => {
        panel.hidden =
          panel.dataset.detailsPanel !== target;
      });
    });
  });
}

// Search
function initSearch() {
  const input = qs('.search-box input');

  if (!input) return;

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && input.value.trim()) {
      e.preventDefault();

      showToast(
        'This prototype currently contains one featured product.'
      );
    }
  });
}

// Initialize pages
document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  initSearch();

  const page = document.body.dataset.page;

  if (page === 'product') initProductPage();
  if (page === 'details') initDetailsPage();
  if (page === 'cart') initCartPage();
  if (page === 'address') initAddressPage();
  if (page === 'checkout') initCheckoutPage();
  if (page === 'payment') initPaymentPage();
  if (page === 'confirmation') initConfirmationPage();
  if (page === 'receipt') initReceiptPage();
});
