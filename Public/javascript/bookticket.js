const firebaseConfig = {
    apiKey: "AIzaSyDenSLU1RCWSP54VduQo6ho6QTQEjHSBiI",
    authDomain: "cinemaaccess-6710a.firebaseapp.com",
    projectId: "cinemaaccess-6710a",
    storageBucket: "cinemaaccess-6710a.firebasestorage.app",
    messagingSenderId: "335112057413",
    appId: "1:335112057413:web:dc78687c0f93567493a92c",
    databaseURL: "https://cinemaaccess-6710a-default-rtdb.firebaseio.com"
};

const app = firebase.initializeApp(firebaseConfig);
const database = firebase.database();
const auth = firebase.auth();

(function () {
    emailjs.init("TfRysiTv4AqrtGYIt");
})();

// ─── STATE ────────────────────────────────────────────────────────────────────

const cart = {};
let allProducts = [];
let currentMovie = null;
let currentUser = null;
let selectedSeats = [];       // array of seatIds the user is holding
let seatHoldRefs = {};        // { seatId: databaseRef }
let seatTimerInterval = null;
let holdExpiresAt = null;
let seatsListener = null;

const MAX_SEATS = 6;
const HOLD_DURATION_MS = 10 * 60 * 1000;
const WARNING_MS = 2 * 60 * 1000;

// ─── AUTH GATE ────────────────────────────────────────────────────────────────

auth.onAuthStateChanged(function (user) {
    if (user) {
        currentUser = user;
        updateHeader(user);
        loadTicket();
        foodDrinks();
    } else {
        // Not logged in — save current URL and redirect to login
        sessionStorage.setItem('redirectAfterLogin', window.location.href);
        location.href = './login.html';
    }
});

function updateHeader(user) {
    const ctaDiv = document.querySelector('.cta');
    if (!ctaDiv) return;
    const name = user.displayName || user.email.split('@')[0];
    ctaDiv.innerHTML = `
        <span style="color:rgba(255,255,255,0.7);font-size:13px;margin-right:4px;">Hi, <strong style="color:#fff">${name}</strong></span>
        <button class="btn" onclick="logoutUser()" style="padding:8px 12px;font-size:12px;color:#ff6b6b;border-color:rgba(255,107,107,0.3);">Logout</button>
    `;
}

function logoutUser() {
    const confirm_ = confirm("Are you sure you want to log out?");
    if (confirm_) {
        releaseAllSeats();
        auth.signOut().then(() => location.href = '../index.html');
    }
}

// ─── URL PARAMS ───────────────────────────────────────────────────────────────

function getParam(key) {
    return new URLSearchParams(window.location.search).get(key);
}

function getShowtimeKey() {
    // Build a unique key from movie + state + cinema + date + time
    const movieId = getParam('movieId') || getParam('id');
    const state   = getParam('state');
    const cinema  = getParam('cinema');
    const date    = getParam('showdate');
    const time    = getParam('showtime');
    if (!movieId || !state || !cinema || !date || !time) return null;
    // Sanitize for Firebase key (no . # $ [ ] /)
    const safe = str => str.replace(/[.#$[\]/\s]/g, '_');
    return `${safe(movieId)}_${safe(state)}_${safe(cinema)}_${safe(date)}_${safe(time)}`;
}

// ─── LOAD TICKET ─────────────────────────────────────────────────────────────

async function loadTicket() {
    const movieId = getParam('movieId') || getParam('movieIds') || getParam('id');

    if (!movieId) {
        document.getElementById('ticketContainer').innerHTML =
            '<div class="loading" style="color:#e50914;">No movie selected. Please go back and select a movie.</div>';
        return;
    }

    if (currentMovie && currentMovie.id === movieId) {
        renderTicket(currentMovie);
        return;
    }

    document.getElementById('ticketContainer').innerHTML = '<div class="loading">Loading ticket...</div>';

    const paths = [`showingNowMovies/${movieId}`, `Movies/${movieId}`];

    for (let path of paths) {
        try {
            let response = await fetch(`https://cinemaaccess-6710a-default-rtdb.firebaseio.com/${path}.json`);
            let movie = await response.json();

            if (movie && movie.title) {
                currentMovie = {
                    id: movieId,
                    title: movie.title,
                    price: parseFloat(movie.price) || 0,
                    poster: movie.poster || movie.image,
                    genre: movie.genre,
                    duration: movie.duration
                };

                const ticketId = `ticket-${movieId}`;
                const ticketProduct = {
                    id: ticketId,
                    name: `${movie.title} - Ticket`,
                    price: currentMovie.price,
                    poster: currentMovie.poster,
                    type: 'ticket'
                };

                const existingIndex = allProducts.findIndex(p => p.id === ticketId);
                if (existingIndex === -1) allProducts.push(ticketProduct);
                else allProducts[existingIndex] = ticketProduct;

                renderTicket(currentMovie);

                // Show seat picker below ticket info
                renderSeatSection();
                return;
            }
        } catch (error) {
            console.log(`Path ${path} failed:`, error.message);
        }
    }

    document.getElementById('ticketContainer').innerHTML =
        '<div class="loading" style="color:#e50914;">Movie not found. Please go back and try again.</div>';
}

function renderTicket(movie) {
    document.getElementById('ticketContainer').innerHTML = `
        <div class="product-card">
            <div class="product-image">
                <img src="${movie.poster}" alt="${movie.title}">
            </div>
            <div class="product-info">
                <h2>${movie.title}</h2>
                ${movie.genre ? `<p class="movie-meta">${movie.genre}${movie.duration ? ' • ' + movie.duration : ''}</p>` : ''}
                <div class="product-price">₦${movie.price.toLocaleString()} per ticket</div>
                <div style="margin-top:12px;font-size:13px;color:rgba(255,255,255,0.5);">
                    Select up to ${MAX_SEATS} seats below — one ticket per seat
                </div>
            </div>
        </div>
    `;
}

// ─── SEAT PICKER ─────────────────────────────────────────────────────────────

function renderSeatSection() {
    const showtimeKey = getShowtimeKey();

    // Build seat section HTML
    const seatSection = document.createElement('section');
    seatSection.className = 'booking-section';
    seatSection.id = 'seatSection';
    seatSection.innerHTML = `
        <h2 class="section-title">💺 Pick Your Seat</h2>

        ${!showtimeKey ? `
            <div style="color:rgba(255,255,255,0.5);font-size:14px;padding:16px 0;">
                No showtime info found. <a href="javascript:history.back()" style="color:#e8ff47;">Go back</a> and select your location and showtime first.
            </div>
        ` : `
            <div class="seat-legend">
                <span class="legend-item"><span class="seat-dot available"></span> Available</span>
                <span class="legend-item"><span class="seat-dot held"></span> Held (10 min)</span>
                <span class="legend-item"><span class="seat-dot taken"></span> Taken</span>
                <span class="legend-item"><span class="seat-dot yours"></span> Your Seat</span>
            </div>

            <div class="screen-label">🎬 SCREEN</div>
            <div class="seat-grid" id="seatGrid">
                <div class="loading">Loading seats...</div>
            </div>

            <div id="seatStatus" class="seat-status"></div>
            <div id="seatTimer" class="seat-timer" style="display:none;"></div>

            <div style="margin-top:8px;font-size:12px;color:rgba(255,255,255,0.35);text-align:center;">
                Seat holds expire after 10 minutes if payment is not completed.
            </div>
        `}
    `;

    // Insert after ticketContainer's parent section
    const ticketSection = document.getElementById('ticketContainer').closest('section') ||
                          document.getElementById('ticketContainer').parentElement;
    ticketSection.after(seatSection);

    if (showtimeKey) listenToSeats(showtimeKey);
}

function listenToSeats(showtimeKey) {
    const seatsRef = database.ref(`seats/${showtimeKey}`);

    // Detach any previous listener
    if (seatsListener) seatsListener.off();
    seatsListener = seatsRef;

    seatsRef.on('value', function (snapshot) {
        const seatsData = snapshot.val() || {};
        renderSeatGrid(seatsData, showtimeKey);
    }, function (error) {
        console.error('Seats listener error:', error);
        document.getElementById('seatGrid').innerHTML =
            '<div style="color:#e50914;font-size:13px;">Could not load seats. Check your connection.</div>';
    });
}

function renderSeatGrid(seatsData, showtimeKey) {
    const grid = document.getElementById('seatGrid');
    if (!grid) return;

    const now = Date.now();
    grid.innerHTML = '';

    let unavailableCount = 0;

    for (let i = 1; i <= 50; i++) {
        const seatId = `seat_${i}`;
        const seatData = seatsData[seatId];
        const isYours = selectedSeats.includes(seatId);

        let status = 'available';

        if (seatData) {
            if (seatData.status === 'taken') {
                status = 'taken';
                unavailableCount++;
            } else if (seatData.status === 'held' && seatData.expiresAt > now) {
                if (seatData.heldBy === currentUser.uid) {
                    status = 'yours';
                } else {
                    status = 'held';
                    unavailableCount++;
                }
            }
        }

        // If it's in our selectedSeats array, always show as yours
        if (isYours && status !== 'taken') status = 'yours';

        const btn = document.createElement('button');
        btn.className = `seat ${status}`;
        btn.textContent = i;
        btn.dataset.seatId = seatId;
        btn.disabled = (status === 'taken' || status === 'held');

        if (status === 'yours') {
            btn.onclick = () => releaseOneSeat(showtimeKey, seatId);
            btn.title = 'Click to release this seat';
        } else if (status === 'available') {
            btn.onclick = () => holdSeat(showtimeKey, seatId);
        }

        grid.appendChild(btn);
    }

    // Update seat count label
    updateSeatCountLabel();

    // Sold out check
    const statusEl = document.getElementById('seatStatus');
    if (unavailableCount >= 50 && selectedSeats.length === 0) {
        if (statusEl) {
            statusEl.textContent = '🚫 This showing is sold out.';
            statusEl.style.color = '#e50914';
        }
    }
}

function updateSeatCountLabel() {
    const count = selectedSeats.length;
    if (count === 0) {
        updateSeatStatus('Click seats to select them. You can pick up to ' + MAX_SEATS + ' seats.');
    } else {
        const seatLabels = selectedSeats.map(s => s.replace('seat_', 'Seat ')).join(', ');
        updateSeatStatus(`✅ ${count} seat${count > 1 ? 's' : ''} selected: ${seatLabels}`);
    }
}

async function holdSeat(showtimeKey, seatId) {
    if (!currentUser) return;

    if (selectedSeats.length >= MAX_SEATS) {
        updateSeatStatus(`⚠️ Maximum ${MAX_SEATS} seats per booking. Release a seat to pick another.`, true);
        return;
    }

    const now = Date.now();
    // All seats share the same expiry — reset timer from now on each new pick
    const expiresAt = now + HOLD_DURATION_MS;
    const seatRef = database.ref(`seats/${showtimeKey}/${seatId}`);

    try {
        const result = await seatRef.transaction(function (currentData) {
            if (currentData === null || currentData.status === 'available') {
                return { status: 'held', heldBy: currentUser.uid, heldAt: now, expiresAt };
            } else if (currentData.status === 'held' && currentData.expiresAt <= now) {
                return { status: 'held', heldBy: currentUser.uid, heldAt: now, expiresAt };
            }
            return; // abort — seat taken by someone else
        });

        if (result.committed) {
            selectedSeats.push(seatId);
            seatHoldRefs[seatId] = seatRef;
            holdExpiresAt = expiresAt;

            // Sync ticket count in cart with seat count
            syncTicketCart();
            showCheckout();
            restartTimer(expiresAt);

        } else {
            updateSeatStatus('⚠️ That seat was just taken. Please pick another.', true);
        }

    } catch (error) {
        console.error('Hold seat error:', error);
        updateSeatStatus('Could not hold seat. Check your connection.', true);
    }
}

async function releaseOneSeat(showtimeKey, seatId) {
    const confirm_ = confirm(`Release Seat ${seatId.replace('seat_', '')}?`);
    if (!confirm_) return;

    const ref = seatHoldRefs[seatId];
    if (ref) {
        try {
            await ref.transaction(function (data) {
                if (data && data.heldBy === currentUser.uid && data.status === 'held') {
                    return { status: 'available', heldBy: null, heldAt: null, expiresAt: null };
                }
                return data;
            });
        } catch (e) { console.log('Release error:', e); }
        delete seatHoldRefs[seatId];
    }

    selectedSeats = selectedSeats.filter(s => s !== seatId);
    syncTicketCart();

    if (selectedSeats.length === 0) {
        clearInterval(seatTimerInterval);
        const timerEl = document.getElementById('seatTimer');
        if (timerEl) timerEl.style.display = 'none';
        hideCheckout();
    }

    updateSeatCountLabel();
}

async function releaseAllSeats() {
    clearInterval(seatTimerInterval);
    if (window._autoReleaseTimeout) clearTimeout(window._autoReleaseTimeout);

    const releases = Object.entries(seatHoldRefs).map(([seatId, ref]) =>
        ref.transaction(function (data) {
            if (data && data.heldBy === currentUser?.uid && data.status === 'held') {
                return { status: 'available', heldBy: null, heldAt: null, expiresAt: null };
            }
            return data;
        }).catch(e => console.log('Release error:', e))
    );

    await Promise.all(releases);

    selectedSeats = [];
    seatHoldRefs = {};
    holdExpiresAt = null;

    const timerEl = document.getElementById('seatTimer');
    if (timerEl) timerEl.style.display = 'none';
}

function syncTicketCart() {
    const ticketId = `ticket-${currentMovie.id}`;
    if (selectedSeats.length > 0) {
        cart[ticketId] = selectedSeats.length;
    } else {
        delete cart[ticketId];
    }
    updateCartTotal();
    updateSeatCountLabel();
}

function restartTimer(expiresAt) {
    clearInterval(seatTimerInterval);
    if (window._autoReleaseTimeout) clearTimeout(window._autoReleaseTimeout);

    const timerEl = document.getElementById('seatTimer');
    if (timerEl) timerEl.style.display = 'block';

    let warnedAt2Min = false;

    seatTimerInterval = setInterval(function () {
        const remaining = expiresAt - Date.now();

        if (remaining <= 0) {
            clearInterval(seatTimerInterval);
            if (timerEl) { timerEl.textContent = '⏰ Seat holds expired.'; timerEl.style.color = '#e50914'; }
            autoExpireAllSeats();
            return;
        }

        const mins = Math.floor(remaining / 60000);
        const secs = Math.floor((remaining % 60000) / 1000);
        if (timerEl) timerEl.textContent = `⏱ Seats held: ${mins}:${secs.toString().padStart(2, '0')} remaining`;

        if (remaining <= WARNING_MS && !warnedAt2Min) {
            warnedAt2Min = true;
            if (timerEl) timerEl.style.color = '#ff8c00';
            alert('⚠️ Only 2 minutes left to complete your payment! Your seats will be released if you don\'t pay in time.');
        }

        if (remaining <= 30000 && timerEl) timerEl.style.color = '#e50914';

    }, 1000);

    // Auto-release at expiry
    window._autoReleaseTimeout = setTimeout(autoExpireAllSeats, expiresAt - Date.now());
}

async function autoExpireAllSeats() {
    if (selectedSeats.length === 0) return;
    await releaseAllSeats();
    const ticketId = `ticket-${currentMovie.id}`;
    delete cart[ticketId];
    updateCartTotal();
    hideCheckout();
    updateSeatStatus('⏰ Your seat holds expired. Please pick seats again.', true);
}

function updateSeatStatus(msg, isError = false) {
    const el = document.getElementById('seatStatus');
    if (!el) return;
    el.textContent = msg;
    el.style.color = isError ? '#e50914' : '#e8ff47';
}

// ─── FOOD & DRINKS ────────────────────────────────────────────────────────────

async function foodDrinks() {
    document.querySelector('.foodcontainer').innerHTML = '<div class="loading">Loading food & drinks...</div>';

    try {
        let response = await fetch('https://cinemaaccess-6710a-default-rtdb.firebaseio.com/Food&Drinks.json');
        let data = await response.json();

        if (!data) {
            document.querySelector('.foodcontainer').innerHTML = '<div class="loading">No food items available</div>';
            return;
        }

        document.querySelector('.foodcontainer').innerHTML = '';

        let foodDrinksArray = Object.keys(data).map(key => ({
            id: key,
            name: data[key].name,
            price: parseFloat(data[key].price) || 0,
            poster: data[key].poster,
            type: 'food'
        }));

        allProducts = allProducts.filter(p => p.type !== 'food');
        allProducts.push(...foodDrinksArray);

        foodDrinksArray.forEach((foodObj) => {
            let quantity = cart[foodObj.id] || 0;
            document.querySelector('.foodcontainer').innerHTML += `
                <div class="product-card">
                    <div class="product-image">
                        <img src="${foodObj.poster}" alt="${foodObj.name}">
                    </div>
                    <div class="product-info">
                        <h2>${foodObj.name}</h2>
                        <div class="product-price">₦${foodObj.price.toLocaleString()}</div>
                        <div class="button-area">
                            <button class="btn-minus ${quantity === 0 ? 'hidden' : ''}" onclick="removeFromCart('${foodObj.id}')">−</button>
                            <span class="quantity ${quantity === 0 ? 'hidden' : ''}">${quantity}</span>
                            <button class="btn-plus" onclick="addToCart('${foodObj.id}')">+</button>
                        </div>
                    </div>
                </div>
            `;
        });

    } catch (error) {
        console.error('Error loading food:', error);
        document.querySelector('.foodcontainer').innerHTML =
            '<div class="loading" style="color:#e50914;">Error loading food items</div>';
    }
}

// ─── CART ─────────────────────────────────────────────────────────────────────

function addToCart(productId) {
    cart[productId] = (cart[productId] || 0) + 1;

    const product = allProducts.find(p => p.id === productId);
    if (product && product.type === 'ticket') {
        renderTicket(currentMovie);
    } else {
        updateFoodCard(productId);
    }

    updateCartTotal();
    showCheckout();
}

function removeFromCart(productId) {
    if (cart[productId]) {
        cart[productId]--;
        if (cart[productId] === 0) delete cart[productId];
    }

    const product = allProducts.find(p => p.id === productId);
    if (product && product.type === 'ticket') {
        renderTicket(currentMovie);
    } else {
        updateFoodCard(productId);
    }

    updateCartTotal();
    if (Object.keys(cart).length === 0) hideCheckout();
}

function updateFoodCard(productId) {
    const quantity = cart[productId] || 0;
    document.querySelectorAll('.foodcontainer .product-card').forEach(card => {
        const area = card.querySelector('.button-area');
        if (area && area.innerHTML.includes(productId)) {
            area.innerHTML = `
                <button class="btn-minus ${quantity === 0 ? 'hidden' : ''}" onclick="removeFromCart('${productId}')">−</button>
                <span class="quantity ${quantity === 0 ? 'hidden' : ''}">${quantity}</span>
                <button class="btn-plus" onclick="addToCart('${productId}')">+</button>
            `;
        }
    });
}

function updateCartTotal() {
    let totalPrice = 0;
    for (let productId in cart) {
        let product = allProducts.find(p => p.id === productId);
        if (product) totalPrice += product.price * cart[productId];
    }
    updateCheckoutSection(totalPrice);
}

function updateCheckoutSection(totalPrice) {
    let cartItemsDiv = document.getElementById('cartItems');
    cartItemsDiv.innerHTML = '';

    for (let productId in cart) {
        let product = allProducts.find(p => p.id === productId);
        if (product) {
            let quantity = cart[productId];
            let itemTotal = product.price * quantity;
            let icon = product.type === 'ticket' ? '🎬' : '🍿';
            cartItemsDiv.innerHTML += `
                <div class="cart-item-row">
                    <span>${icon} ${product.name}</span>
                    <span class="cart-item-quantity">x${quantity}</span>
                    <span style="font-weight:bold">₦${itemTotal.toLocaleString()}</span>
                </div>
            `;
        }
    }
    document.getElementById('checkoutTotal').textContent = '₦' + totalPrice.toLocaleString();
}

function showCheckout() { document.getElementById('checkoutSection').style.display = 'block'; }
function hideCheckout() { document.getElementById('checkoutSection').style.display = 'none'; }

// ─── PAYMENT ──────────────────────────────────────────────────────────────────

function proceedPayment() {
    if (Object.keys(cart).length === 0) {
        alert('Your cart is empty!');
        return;
    }

    const ticketId = `ticket-${currentMovie?.id}`;
    const hasTicket = cart[ticketId] > 0;
    if (hasTicket && selectedSeats.length === 0) {
        alert('Please select at least one seat before proceeding to payment.');
        return;
    }

    let total = document.getElementById('checkoutTotal').textContent;
    let ticketCount = 0, foodCount = 0;
    for (let productId in cart) {
        const product = allProducts.find(p => p.id === productId);
        if (product) {
            if (product.type === 'ticket') ticketCount += cart[productId];
            else foodCount += cart[productId];
        }
    }

    const seatLabels = selectedSeats.map(s => s.replace('seat_', 'Seat ')).join(', ');
    const summary = `Order Summary:\nTickets: ${ticketCount}${seatLabels ? ` (${seatLabels})` : ''}\nFood & Drinks: ${foodCount}\nTotal: ${total}\n\nProceed to payment?`;
    if (confirm(summary)) {
        paystackPayment();
    }
}

function paystackPayment() {
    const user = currentUser;
    const email = user.email;
    const name = user.displayName || user.email.split('@')[0];

    let totalPrice = 0;
    for (let productId in cart) {
        const product = allProducts.find(p => p.id === productId);
        if (product) totalPrice += product.price * cart[productId];
    }

    const reference = 'CIN-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9);

    const popup = PaystackPop.setup({
        key: 'pk_test_3198cbfad00c0964fc80ba081dbecfa42bf4960d',
        email: email,
        amount: Math.round(totalPrice * 100),
        ref: reference,
        onClose: function() {
            alert('Payment cancelled. Your seats are still held — complete payment before your time runs out.');
        },
        callback: function(response) {
            handlePaymentSuccess(response, name, email, totalPrice).then(function() {
                backToHome();
            });
        },
        onError: function(error) {
            alert('Payment error: ' + error.message);
        }
    });

    popup.openIframe();
}

async function handlePaymentSuccess(response, name, email, totalPrice) {
    const showtimeKey = getShowtimeKey();

    // Mark ALL held seats as permanently taken
    if (selectedSeats.length > 0 && showtimeKey) {
        const seatUpdates = {};
        selectedSeats.forEach(seatId => {
            seatUpdates[`seats/${showtimeKey}/${seatId}`] = {
                status: 'taken',
                takenBy: currentUser.uid,
                takenAt: Date.now(),
                reference: response.reference
            };
        });
        try {
            await database.ref().update(seatUpdates);
            clearInterval(seatTimerInterval);
            if (window._autoReleaseTimeout) clearTimeout(window._autoReleaseTimeout);
        } catch (e) {
            console.error('Could not mark seats as taken:', e);
        }
    }

    // Build order items
    let orderItemsText = '';
    let orderItemsArray = [];
    for (let productId in cart) {
        const product = allProducts.find(p => p.id === productId);
        if (product) {
            const quantity = cart[productId];
            const itemTotal = product.price * quantity;
            const icon = product.type === 'ticket' ? '🎬' : '🍿';
            orderItemsText += `${icon} ${product.name} x${quantity} - ₦${itemTotal.toLocaleString()}\n`;
            orderItemsArray.push({ id: product.id, name: product.name, type: product.type, quantity, price: product.price, total: itemTotal });
        }
    }

    const seatLabels = selectedSeats.map(s => s.replace('seat_', 'Seat ')).join(', ');

    const orderData = {
        reference: response.reference,
        customer: { name, email },
        seats: selectedSeats,
        showtime: {
            state: getParam('state'),
            cinema: getParam('cinema'),
            date: getParam('showdate'),
            time: getParam('showtime')
        },
        items: orderItemsArray,
        total: totalPrice,
        movie: currentMovie ? currentMovie.title : null,
        movieId: currentMovie ? currentMovie.id : null,
        timestamp: Date.now(),
        date: new Date().toISOString()
    };

    try {
        await database.ref(`orders/${currentUser.uid}/${response.reference}`).set(orderData);
    } catch (e) {
        console.error('Order save error:', e);
    }

    try {
        await emailjs.send('service_jffx0nb', 'template_4yilclx', {
            customer_name: name,
            customer_email: email,
            reference: response.reference,
            total_amount: '₦' + totalPrice.toLocaleString(),
            order_items: orderItemsText,
            movie_title: currentMovie ? currentMovie.title : 'Cinema Ticket',
            seat: seatLabels || 'N/A'
        });
    } catch (e) {
        console.error('Email send error:', e);
    }

    alert(`Payment successful! 🎉\nSeats: ${seatLabels || 'N/A'}\nConfirmation sent to ${email}.\nView in My Orders.`);
}

// ─── NAVIGATION ───────────────────────────────────────────────────────────────

function backToHome() { location.href = '../index.html'; }
function returnToHomepage() { location.href = '../index.html'; }
function fooddrink() { location.href = './food&drink.html'; }
function theCube() { location.href = './thecube.html'; }
function login() { location.href = './login.html'; }

// Release seat if user closes/leaves the page without paying
window.addEventListener('beforeunload', function () {
    if (selectedSeats.length > 0) {
        Object.entries(seatHoldRefs).forEach(([seatId, ref]) => {
            ref.transaction(function (data) {
                if (data && data.heldBy === currentUser?.uid && data.status === 'held') {
                    return { status: 'available', heldBy: null, heldAt: null, expiresAt: null };
                }
                return data;
            });
        });
    }
});