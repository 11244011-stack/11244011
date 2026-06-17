// Product Data Definition
const PRODUCTS = {
  mfg: {
    id: 'mfg',
    name: '招牌米粉羹',
    price: 40,
    icon: '🥣',
    optionGroups: [
      {
        id: 'spicy',
        name: '辣度選擇',
        options: ['不辣', '微辣', '中辣', '大辣']
      },
      {
        id: 'cilantro',
        name: '香菜配料',
        options: ['加香菜', '去香菜']
      },
      {
        id: 'garlic',
        name: '蒜泥配料',
        options: ['加蒜泥', '去蒜泥']
      }
    ]
  },
  hc: {
    id: 'hc',
    name: '古早味紅茶',
    price: 15,
    icon: '🥤',
    optionGroups: [
      {
        id: 'sweetness',
        name: '甜度選擇',
        options: ['正常甜', '半糖', '微糖', '無糖']
      },
      {
        id: 'ice',
        name: '冰量選擇',
        options: ['正常冰', '少冰', '去冰', '常溫']
      }
    ]
  },
  cyd: {
    id: 'cyd',
    name: '香滷茶葉蛋',
    price: 10,
    icon: '🥚',
    optionGroups: [] // No customizable option groups, direct add to cart
  }
};

// Application State
let state = {
  cart: [],
  orders: [],
  activeOrderId: null,
  checkoutMode: 'takeout', // 'takeout' | 'dinein'
  modalQty: 1,
  modalProduct: null
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  loadFromLocalStorage();
  initEventListeners();
  updateCartBadge();
  renderMerchantOrders();
  checkActiveOrderFromUrlOrState();
});

// Load orders and ongoing active order tracking from localStorage
function loadFromLocalStorage() {
  const savedOrders = localStorage.getItem('di_ju_temple_orders');
  if (savedOrders) {
    try {
      state.orders = JSON.parse(savedOrders);
    } catch (e) {
      console.error('Error parsing orders from localStorage:', e);
      state.orders = [];
    }
  }

  const savedActiveOrderId = localStorage.getItem('di_ju_temple_active_order_id');
  if (savedActiveOrderId) {
    state.activeOrderId = savedActiveOrderId;
  }
}

// Save orders to localStorage
function saveOrdersToLocalStorage() {
  localStorage.setItem('di_ju_temple_orders', JSON.stringify(state.orders));
}

// Event Listeners Binding
function initEventListeners() {
  // Sticky Header Effect
  window.addEventListener('scroll', () => {
    const header = document.getElementById('main-header');
    if (window.scrollY > 20) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // Cart Drawer Trigger
  document.getElementById('cart-trigger-btn').addEventListener('click', openCartDrawer);
  document.getElementById('cart-close-btn').addEventListener('click', closeCartDrawer);

  // Menu Add buttons
  document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const itemId = btn.getAttribute('data-item-id');
      handleMenuItemClick(itemId);
    });
  });

  // Modal Quantity Actions
  document.getElementById('modal-qty-minus').addEventListener('click', () => adjustModalQty(-1));
  document.getElementById('modal-qty-plus').addEventListener('click', () => adjustModalQty(1));
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  document.getElementById('modal-confirm-btn').addEventListener('click', confirmAddModalToCart);

  // Close modal when clicking overlay outside content
  document.getElementById('customization-modal').addEventListener('click', (e) => {
    if (e.target.id === 'customization-modal') closeModal();
  });

  // Checkout transitions
  document.getElementById('cart-checkout-btn').addEventListener('click', navigateToCheckout);
  document.getElementById('btn-back-to-menu').addEventListener('click', navigateToMenu);

  // Checkout Mode Toggle
  document.getElementById('toggle-takeout').addEventListener('click', () => setCheckoutMode('takeout'));
  document.getElementById('toggle-dinein').addEventListener('click', () => setCheckoutMode('dinein'));

  // Checkout Form Submission
  document.getElementById('checkout-order-form').addEventListener('submit', handleOrderSubmit);

  // Order Tracker restart order
  document.getElementById('btn-restart-order').addEventListener('click', restartNewOrder);

  // Merchant simulator toggle
  document.getElementById('merchant-toggle-btn').addEventListener('click', toggleMerchantPanel);
  document.getElementById('merchant-close-btn').addEventListener('click', closeMerchantPanel);
  document.getElementById('merchant-overlay').addEventListener('click', closeMerchantPanel);
  document.getElementById('merchant-clear-all').addEventListener('click', clearAllMerchantOrders);
}

// Toast notification helper
function showToast(message, iconClass = 'fa-circle-check') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<i class="fa-solid ${iconClass}"></i> ${message}`;
  container.appendChild(toast);

  // Remove from DOM after animation finishes
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// Menu Click Logic: checks if item has options or is simple
function handleMenuItemClick(itemId) {
  const product = PRODUCTS[itemId];
  if (!product) return;

  if (product.optionGroups.length === 0) {
    // Simple item (like tea egg): directly add to cart
    addToCart(itemId, {}, 1);
    showToast(`已將 1 個 ${product.name} 加入購物車！`, 'fa-cart-plus');
    animateCartBadge();
  } else {
    // Has options: open customization modal
    openCustomizationModal(product);
  }
}

// Customization Modal Logic
function openCustomizationModal(product) {
  state.modalProduct = product;
  state.modalQty = 1;

  document.getElementById('modal-item-title').textContent = product.name;
  document.getElementById('modal-qty-val').textContent = state.modalQty;

  // Build Option HTML
  const optionsContainer = document.getElementById('modal-options-container');
  optionsContainer.innerHTML = '';

  product.optionGroups.forEach(group => {
    const groupEl = document.createElement('div');
    groupEl.className = 'option-group';
    
    let optionsHtml = '';
    group.options.forEach((opt, idx) => {
      const checked = idx === 0 ? 'checked' : '';
      optionsHtml += `
        <label class="option-pill" id="opt-pill-${group.id}-${idx}">
          <input type="radio" name="opt-${group.id}" value="${opt}" ${checked} onchange="updateModalPrice()">
          <span class="option-pill-label">${opt}</span>
        </label>
      `;
    });

    groupEl.innerHTML = `
      <div class="option-group-title">${group.name} <span>(必選)</span></div>
      <div class="options-grid">${optionsHtml}</div>
    `;
    optionsContainer.appendChild(groupEl);
  });

  updateModalPrice();
  document.getElementById('customization-modal').classList.add('active');
}

function closeModal() {
  document.getElementById('customization-modal').classList.remove('active');
  state.modalProduct = null;
}

function adjustModalQty(val) {
  state.modalQty = Math.max(1, state.modalQty + val);
  document.getElementById('modal-qty-val').textContent = state.modalQty;
  updateModalPrice();
}

function updateModalPrice() {
  if (!state.modalProduct) return;
  const total = state.modalProduct.price * state.modalQty;
  document.getElementById('modal-total-price').textContent = `$${total}`;
}

// Collect chosen options and confirm add to cart
function confirmAddModalToCart() {
  if (!state.modalProduct) return;

  const selectedOptions = {};
  state.modalProduct.optionGroups.forEach(group => {
    const checkedInput = document.querySelector(`input[name="opt-${group.id}"]:checked`);
    if (checkedInput) {
      selectedOptions[group.id] = checkedInput.value;
    }
  });

  addToCart(state.modalProduct.id, selectedOptions, state.modalQty);
  
  const productName = state.modalProduct.name;
  closeModal();
  showToast(`已將 ${state.modalQty} 份 ${productName} 加入購物車！`, 'fa-cart-plus');
  animateCartBadge();
}

// Add Item to Cart Array
function addToCart(itemId, options, qty) {
  const product = PRODUCTS[itemId];
  if (!product) return;

  // Check if identical item (same ID and same options) exists in cart
  const existingItemIndex = state.cart.findIndex(item => {
    if (item.itemId !== itemId) return false;
    // Compare options objects
    return JSON.stringify(item.options) === JSON.stringify(options);
  });

  if (existingItemIndex > -1) {
    state.cart[existingItemIndex].quantity += qty;
    state.cart[existingItemIndex].price = state.cart[existingItemIndex].quantity * product.price;
  } else {
    state.cart.push({
      id: Date.now() + Math.random().toString(36).substr(2, 5),
      itemId: itemId,
      name: product.name,
      basePrice: product.price,
      options: options,
      quantity: qty,
      price: product.price * qty,
      icon: product.icon
    });
  }

  updateCartBadge();
  renderCartItems();
}

// Cart Badge animations and counts
function updateCartBadge() {
  const badge = document.getElementById('cart-badge-count');
  const totalQty = state.cart.reduce((sum, item) => sum + item.quantity, 0);

  if (totalQty > 0) {
    badge.textContent = totalQty;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}

function animateCartBadge() {
  const badge = document.getElementById('cart-badge-count');
  badge.classList.add('pop');
  setTimeout(() => {
    badge.classList.remove('pop');
  }, 300);
}

// Render Cart Drawer Contents
function renderCartItems() {
  const itemsContainer = document.getElementById('cart-items-container');
  const emptyMsg = document.getElementById('cart-empty-message');
  const summarySection = document.getElementById('cart-summary-section');
  const footerSection = document.getElementById('cart-footer-section');

  if (state.cart.length === 0) {
    itemsContainer.style.display = 'none';
    emptyMsg.style.display = 'flex';
    summarySection.style.display = 'none';
    footerSection.style.display = 'none';
    return;
  }

  itemsContainer.style.display = 'flex';
  emptyMsg.style.display = 'none';
  summarySection.style.display = 'flex';
  footerSection.style.display = 'block';

  itemsContainer.innerHTML = '';

  state.cart.forEach(item => {
    const itemEl = document.createElement('div');
    itemEl.className = 'cart-item';
    
    // Format options description
    const optionsText = Object.values(item.options).join(', ');

    itemEl.innerHTML = `
      <div style="font-size:2rem">${item.icon}</div>
      <div class="cart-item-details">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-options">${optionsText || '無客製選項'}</div>
        <div class="cart-item-meta">
          <div class="quantity-control" style="transform: scale(0.85); transform-origin: left center;">
            <button class="quantity-btn" onclick="adjustCartItemQty('${item.id}', -1)">-</button>
            <span class="quantity-val">${item.quantity}</span>
            <button class="quantity-btn" onclick="adjustCartItemQty('${item.id}', 1)">+</button>
          </div>
          <div class="cart-item-price">$${item.price}</div>
        </div>
      </div>
      <button class="cart-item-remove" onclick="removeCartItem('${item.id}')" aria-label="刪除此品項">
        <i class="fa-regular fa-trash-can"></i>
      </button>
    `;

    itemsContainer.appendChild(itemEl);
  });

  // Update summary totals
  const totalCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = state.cart.reduce((sum, item) => sum + item.price, 0);

  document.getElementById('cart-summary-count').textContent = `${totalCount} 件`;
  document.getElementById('cart-summary-total').textContent = `$${totalPrice}`;
}

// Global scope helpers for onclick handlers in cart drawer items
window.adjustCartItemQty = function(id, val) {
  const itemIndex = state.cart.findIndex(i => i.id === id);
  if (itemIndex > -1) {
    const item = state.cart[itemIndex];
    item.quantity = Math.max(1, item.quantity + val);
    item.price = item.quantity * item.basePrice;
    updateCartBadge();
    renderCartItems();
  }
};

window.removeCartItem = function(id) {
  const itemIndex = state.cart.findIndex(i => i.id === id);
  if (itemIndex > -1) {
    const itemName = state.cart[itemIndex].name;
    state.cart.splice(itemIndex, 1);
    updateCartBadge();
    renderCartItems();
    showToast(`已從購物車移除 ${itemName}。`, 'fa-trash-can');
  }
};

// Cart UI Drawer Actions
function openCartDrawer() {
  renderCartItems();
  document.getElementById('cart-drawer').classList.add('active');
}

function closeCartDrawer() {
  document.getElementById('cart-drawer').classList.remove('active');
}

// Navigation Screens Toggles
function navigateToCheckout() {
  if (state.cart.length === 0) {
    showToast('購物車內無餐點，請先點餐哦！', 'fa-triangle-exclamation');
    return;
  }
  closeCartDrawer();
  
  // Hide menu screen, show checkout screen
  document.getElementById('menu-screen').style.display = 'none';
  document.getElementById('tracker-screen').style.display = 'none';
  document.getElementById('checkout-screen').style.display = 'block';

  // Render checkout summary
  renderCheckoutSummary();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function navigateToMenu() {
  document.getElementById('checkout-screen').style.display = 'none';
  document.getElementById('tracker-screen').style.display = 'none';
  document.getElementById('menu-screen').style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderCheckoutSummary() {
  const container = document.getElementById('checkout-items-list');
  container.innerHTML = '';

  state.cart.forEach(item => {
    const el = document.createElement('div');
    el.className = 'cart-item';
    el.style.borderBottom = '1px solid var(--border-color)';
    el.style.paddingBottom = '12px';

    const optionsText = Object.values(item.options).join(', ');

    el.innerHTML = `
      <div style="font-size:1.5rem">${item.icon}</div>
      <div class="cart-item-details">
        <div class="cart-item-name" style="font-size:0.95rem">${item.name} <span style="color:var(--text-muted); font-size:0.85rem">x${item.quantity}</span></div>
        <div class="cart-item-options">${optionsText || '無客製選項'}</div>
        <div style="text-align:right; font-weight:700; color:var(--primary); font-size:0.95rem;">$${item.price}</div>
      </div>
    `;
    container.appendChild(el);
  });

  const totalPrice = state.cart.reduce((sum, item) => sum + item.price, 0);
  document.getElementById('summary-subtotal').textContent = `$${totalPrice}`;
  document.getElementById('summary-total').textContent = `$${totalPrice}`;
}

// Checkout Form Mode Selection (Takeout vs Dine-in)
function setCheckoutMode(mode) {
  state.checkoutMode = mode;
  const toggleTakeout = document.getElementById('toggle-takeout');
  const toggleDinein = document.getElementById('toggle-dinein');
  const takeoutFields = document.getElementById('takeout-fields');
  const dineinFields = document.getElementById('dinein-fields');

  const nameInput = document.getElementById('input-customer-name');
  const phoneInput = document.getElementById('input-customer-phone');
  const tableInput = document.getElementById('input-table-number');

  if (mode === 'takeout') {
    toggleTakeout.classList.add('active');
    toggleDinein.classList.remove('active');
    takeoutFields.style.display = 'grid';
    dineinFields.style.display = 'none';

    nameInput.setAttribute('required', 'required');
    phoneInput.setAttribute('required', 'required');
    tableInput.removeAttribute('required');
  } else {
    toggleTakeout.classList.remove('active');
    toggleDinein.classList.add('active');
    takeoutFields.style.display = 'none';
    dineinFields.style.display = 'block';

    nameInput.removeAttribute('required');
    phoneInput.removeAttribute('required');
    tableInput.setAttribute('required', 'required');
  }
}

// Submit Order Event Handler
function handleOrderSubmit(e) {
  e.preventDefault();

  const totalPrice = state.cart.reduce((sum, item) => sum + item.price, 0);
  const orderIdNumber = Math.floor(1000 + Math.random() * 9000);
  const orderId = `#MFG-${orderIdNumber}`;

  let orderDetails = {};
  if (state.checkoutMode === 'takeout') {
    orderDetails = {
      name: document.getElementById('input-customer-name').value.trim(),
      phone: document.getElementById('input-customer-phone').value.trim(),
      pickupTime: document.getElementById('input-pickup-time').value
    };
  } else {
    orderDetails = {
      tableNumber: document.getElementById('input-table-number').value
    };
  }

  const notes = document.getElementById('input-notes').value.trim();

  // Create Order Object
  const newOrder = {
    id: orderId,
    timestamp: new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }),
    type: state.checkoutMode,
    details: orderDetails,
    items: [...state.cart],
    total: totalPrice,
    notes: notes,
    status: 'pending' // 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled'
  };

  // Save order to state and localStorage
  state.orders.unshift(newOrder); // Add to front of history
  saveOrdersToLocalStorage();

  // Track this order
  state.activeOrderId = orderId;
  localStorage.setItem('di_ju_temple_active_order_id', orderId);

  // Reset Form and Cart
  document.getElementById('checkout-order-form').reset();
  state.cart = [];
  updateCartBadge();

  // Navigate to Tracker
  showToast('訂單送出成功！已為您追蹤狀態！', 'fa-circle-check');
  renderOrderTracker(newOrder);

  document.getElementById('checkout-screen').style.display = 'none';
  document.getElementById('tracker-screen').style.display = 'block';
  
  // Render Merchant simulation list to display new order
  renderMerchantOrders();

  // Guide user to the merchant panel at the bottom
  setTimeout(() => {
    showToast('💡 老闆！滑到頁面底部打開「商家模擬控制台」可以變更接單進度喔！', 'fa-lightbulb');
  }, 1000);

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Order Tracker Renderer
function renderOrderTracker(order) {
  if (!order) return;

  document.getElementById('tracker-order-id').textContent = order.id;
  document.getElementById('tracker-info-total').textContent = `$${order.total}`;

  // Fill in user details
  const typeLabel = document.getElementById('tracker-info-type');
  const detailLabel = document.getElementById('tracker-info-detail-label');
  const detailVal = document.getElementById('tracker-info-detail-value');

  if (order.type === 'takeout') {
    typeLabel.textContent = '外帶自取';
    detailLabel.textContent = '預計取餐時間';
    detailVal.textContent = order.details.pickupTime;
  } else {
    typeLabel.textContent = '內用現場吃';
    detailLabel.textContent = '內用桌號';
    detailVal.textContent = `${order.details.tableNumber} 桌`;
  }

  // Update time placed
  document.getElementById('step-time-placed').textContent = `送出時間：${order.timestamp}`;

  // Update ready text description based on type
  const readyInstruction = document.getElementById('step-ready-instruction');
  if (order.type === 'takeout') {
    readyInstruction.textContent = '餐點已準備齊全，請前往櫃檯取餐付費';
  } else {
    readyInstruction.textContent = '餐點已做好，服務人員即將為您送上餐桌';
  }

  // Set Stepper Status
  const steps = {
    pending: { progress: 0, activeIndex: 0, stepsState: ['active', '', '', ''] },
    preparing: { progress: 33, activeIndex: 1, stepsState: ['completed', 'active', '', ''] },
    ready: { progress: 66, activeIndex: 2, stepsState: ['completed', 'completed', 'active', ''] },
    completed: { progress: 100, activeIndex: 3, stepsState: ['completed', 'completed', 'completed', 'completed'] },
    cancelled: { progress: 0, activeIndex: -1, stepsState: ['cancelled', 'cancelled', 'cancelled', 'cancelled'] }
  };

  const currentStepInfo = steps[order.status] || steps.pending;

  // Set visual progress bar height
  document.getElementById('stepper-progress-bar').style.height = `${currentStepInfo.progress}%`;

  // Set individual steps
  const stepElements = [
    document.getElementById('step-placed'),
    document.getElementById('step-preparing'),
    document.getElementById('step-ready'),
    document.getElementById('step-completed')
  ];

  stepElements.forEach((el, idx) => {
    // Reset all status classes
    el.classList.remove('completed', 'active');
    
    const stateVal = currentStepInfo.stepsState[idx];
    if (stateVal === 'completed') {
      el.classList.add('completed');
    } else if (stateVal === 'active') {
      el.classList.add('active');
    } else if (stateVal === 'cancelled') {
      el.classList.add('cancelled');
      el.querySelector('.step-title').style.color = 'var(--text-muted)';
      el.querySelector('.step-badge').style.borderColor = 'var(--border-color)';
      el.querySelector('.step-badge').style.backgroundColor = 'var(--bg-warm)';
    }
  });

  // Handle cancelled custom state
  if (order.status === 'cancelled') {
    document.getElementById('stepper-progress-bar').style.height = '0%';
    document.getElementById('stepper-progress-bar').style.background = '#8C2A18';
    document.getElementById('step-placed').querySelector('.step-title').textContent = '訂單已取消';
    document.getElementById('step-placed').querySelector('.step-desc').textContent = '此筆訂單已被取消/婉拒';
  } else {
    document.getElementById('stepper-progress-bar').style.background = 'linear-gradient(to bottom, var(--success), var(--secondary))';
    document.getElementById('step-placed').querySelector('.step-title').textContent = '訂單已送出';
  }
}

// Check if there's an active order ongoing
function checkActiveOrderFromUrlOrState() {
  if (state.activeOrderId) {
    const activeOrder = state.orders.find(o => o.id === state.activeOrderId);
    if (activeOrder && activeOrder.status !== 'completed' && activeOrder.status !== 'cancelled') {
      renderOrderTracker(activeOrder);
      document.getElementById('menu-screen').style.display = 'none';
      document.getElementById('checkout-screen').style.display = 'none';
      document.getElementById('tracker-screen').style.display = 'block';
    }
  }
}

function restartNewOrder() {
  state.activeOrderId = null;
  localStorage.removeItem('di_ju_temple_active_order_id');
  navigateToMenu();
}

// MERCHANT PANEL SIMULATOR LOGIC
function toggleMerchantPanel() {
  document.getElementById('merchant-panel').classList.add('active');
  document.getElementById('merchant-overlay').classList.add('active');
  renderMerchantOrders();
}

function closeMerchantPanel() {
  document.getElementById('merchant-panel').classList.remove('active');
  document.getElementById('merchant-overlay').classList.remove('active');
}

// Render Orders inside the Merchant Dashboard Table
function renderMerchantOrders() {
  const tbody = document.getElementById('merchant-orders-tbody');
  
  if (state.orders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:40px; color:#7A726E;">
          目前暫無訂單，請於前台送出訂單後在此操作。
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = '';

  state.orders.forEach(order => {
    const row = document.createElement('tr');
    
    // Status Badge
    let statusLabel = '';
    let statusClass = '';
    switch (order.status) {
      case 'pending': statusLabel = '新訂單'; statusClass = 'badge-pending'; break;
      case 'preparing': statusLabel = '製作中'; statusClass = 'badge-preparing'; break;
      case 'ready': statusLabel = '請取餐'; statusClass = 'badge-ready'; break;
      case 'completed': statusLabel = '已完成'; statusClass = 'badge-completed'; break;
      case 'cancelled': statusLabel = '已取消'; statusClass = 'badge-cancelled'; break;
    }

    const badgeHtml = `<span class="merchant-badge ${statusClass}">${statusLabel}</span>`;

    // Customer Detail Description
    let customerInfo = '';
    if (order.type === 'takeout') {
      customerInfo = `<strong>外帶</strong><br>${order.details.name} (${order.details.phone})<br>取餐時間: ${order.details.pickupTime}`;
    } else {
      customerInfo = `<strong>內用</strong><br>桌號: ${order.details.tableNumber} 桌`;
    }

    // Items list summary text
    let itemsText = order.items.map(item => {
      const opts = Object.values(item.options).join(',');
      const optDesc = opts ? ` (${opts})` : '';
      return `${item.name}${optDesc} x ${item.quantity}`;
    }).join('<br>');

    if (order.notes) {
      itemsText += `<br><span style="color:#D9822B; font-size:0.8rem;">備註: ${order.notes}</span>`;
    }

    // Controls action cell
    let actionButtons = '';
    if (order.status === 'pending') {
      actionButtons = `
        <button class="merchant-btn merchant-btn-prepare" onclick="merchantUpdateStatus('${order.id}', 'preparing')">接受並製作</button>
        <button class="merchant-btn merchant-btn-cancel" onclick="merchantUpdateStatus('${order.id}', 'cancelled')">拒絕訂單</button>
      `;
    } else if (order.status === 'preparing') {
      actionButtons = `
        <button class="merchant-btn merchant-btn-ready" onclick="merchantUpdateStatus('${order.id}', 'ready')">餐點製作完成</button>
      `;
    } else if (order.status === 'ready') {
      actionButtons = `
        <button class="merchant-btn merchant-btn-complete" onclick="merchantUpdateStatus('${order.id}', 'completed')">結案已取餐</button>
      `;
    } else {
      actionButtons = `<span style="color:#7A726E; font-size:0.85rem">無可用操作</span>`;
    }

    row.innerHTML = `
      <td style="font-family:'Outfit',sans-serif; font-weight:700;">${order.id}</td>
      <td>${order.type === 'takeout' ? '外帶' : '內用'}</td>
      <td>${customerInfo}</td>
      <td>${itemsText}</td>
      <td style="font-family:'Outfit',sans-serif; font-weight:700; color:var(--secondary)">$${order.total}</td>
      <td>${badgeHtml}</td>
      <td class="merchant-actions-cell">${actionButtons}</td>
    `;

    tbody.appendChild(row);
  });
}

// Merchant Update Status Actions
window.merchantUpdateStatus = function(orderId, newStatus) {
  const orderIndex = state.orders.findIndex(o => o.id === orderId);
  if (orderIndex > -1) {
    const order = state.orders[orderIndex];
    order.status = newStatus;
    saveOrdersToLocalStorage();
    renderMerchantOrders();

    // If the updated order is the one currently tracked, trigger UI update
    if (state.activeOrderId === orderId) {
      renderOrderTracker(order);
      
      // Send a push feedback to the customer via toast
      let notifyMsg = '';
      let notifyIcon = 'fa-bell';
      if (newStatus === 'preparing') {
        notifyMsg = '商家已接受您的訂單，餐點正在熱騰騰製作中！';
        notifyIcon = 'fa-fire';
      } else if (newStatus === 'ready') {
        notifyMsg = order.type === 'takeout' 
          ? '您的餐點已做好囉！請前往櫃檯取餐。' 
          : '您的餐點已做好囉！服務員即將為您送上桌。';
        notifyIcon = 'fa-face-smile-wink';
      } else if (newStatus === 'completed') {
        notifyMsg = '本筆訂單已結案完成！謝謝您的光臨！';
        notifyIcon = 'fa-circle-check';
      } else if (newStatus === 'cancelled') {
        notifyMsg = '您的訂單已被商家取消或退單，如有疑問請洽服務台。';
        notifyIcon = 'fa-circle-xmark';
      }
      showToast(notifyMsg, notifyIcon);
    }
  }
};

// Clear All Orders from Database
function clearAllMerchantOrders() {
  if (confirm('確定要清除所有歷史訂單資料嗎？這將會使進行中的追蹤訂單失效。')) {
    state.orders = [];
    state.activeOrderId = null;
    localStorage.removeItem('di_ju_temple_orders');
    localStorage.removeItem('di_ju_temple_active_order_id');
    renderMerchantOrders();
    navigateToMenu();
    showToast('已清除商家端的所有訂單資料！', 'fa-trash-can');
  }
}
