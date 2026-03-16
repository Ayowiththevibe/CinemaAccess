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
const auth = firebase.auth();
const database = firebase.database();

// ─── AUTH GATE ────────────────────────────────────────────────────────────────

auth.onAuthStateChanged(function (user) {
    if (user) {
        updateHeader(user);
        loadOrders(user);
    } else {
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
    if (confirm('Are you sure you want to log out?')) {
        auth.signOut().then(() => location.href = '../index.html');
    }
}

// ─── LOAD ORDERS ─────────────────────────────────────────────────────────────

async function loadOrders(user) {
    const container = document.getElementById('ordersContainer');
    const subtitle = document.getElementById('ordersSubtitle');

    try {
        const snapshot = await database.ref(`orders/${user.uid}`).once('value');
        const data = snapshot.val();

        if (!data) {
            subtitle.textContent = 'No orders yet.';
            container.innerHTML = `
                <div class="empty-state">
                    <div class="icon">🎬</div>
                    <p>You haven't booked any tickets yet.</p>
                    <a href="../index.html">Browse Movies</a>
                </div>
            `;
            return;
        }

        // Convert to array and sort newest first
        const orders = Object.values(data).sort((a, b) => b.timestamp - a.timestamp);

        subtitle.textContent = `${orders.length} order${orders.length !== 1 ? 's' : ''} found`;
        container.innerHTML = '';

        orders.forEach(order => {
            container.innerHTML += buildOrderCard(order);
        });

    } catch (error) {
        console.error('Error loading orders:', error);
        subtitle.textContent = '';
        container.innerHTML = `
            <div class="empty-state">
                <div class="icon">⚠️</div>
                <p>Could not load orders. Check your connection and try again.</p>
                <a href="javascript:location.reload()">Retry</a>
            </div>
        `;
    }
}

// ─── BUILD ORDER CARD ─────────────────────────────────────────────────────────

function buildOrderCard(order) {
    const date = order.date ? new Date(order.date).toLocaleDateString('en-NG', {
        weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
    }) : 'Unknown date';

    const showtime = order.showtime
        ? `${order.showtime.cinema || ''}, ${order.showtime.state || ''} — ${order.showtime.date || ''} ${order.showtime.time || ''}`
        : '';

    // Seats
    let seatsHTML = '';
    if (order.seats && order.seats.length > 0) {
        const seatLabels = order.seats.map(s => s.replace('seat_', 'Seat ')).join(', ');
        seatsHTML = `<span class="seats-tag">💺 ${seatLabels}</span>`;
    } else if (order.seat) {
        seatsHTML = `<span class="seats-tag">💺 ${order.seat.replace('seat_', 'Seat ')}</span>`;
    }

    // Order items as pills
    let itemsHTML = '';
    if (order.items && order.items.length > 0) {
        itemsHTML = order.items.map(item => {
            const icon = item.type === 'ticket' ? '🎬' : '🍿';
            return `<span class="order-item-pill">${icon} ${item.name} x${item.quantity}</span>`;
        }).join('');
    }

    return `
        <div class="order-card">
            <div class="order-top">
                <div class="order-movie">${order.movie || 'Cinema Ticket'}</div>
                <div class="order-total">₦${(order.total || 0).toLocaleString()}</div>
            </div>

            <div class="order-meta">
                ${showtime ? `<span>📍 ${showtime}</span>` : ''}
                <span>📅 Booked on ${date}</span>
            </div>

            ${seatsHTML ? `<div style="margin-bottom:10px;">${seatsHTML}</div>` : ''}

            ${itemsHTML ? `
                <hr class="order-divider">
                <div class="order-items">${itemsHTML}</div>
            ` : ''}

            <div class="order-ref">Ref: ${order.reference || 'N/A'}</div>
        </div>
    `;
}

// ─── NAVIGATION ───────────────────────────────────────────────────────────────

function returnToHomepage() { location.href = '../index.html'; }
function fooddrink() { location.href = './food&drink.html'; }
function theCube() { location.href = './thecube.html'; }