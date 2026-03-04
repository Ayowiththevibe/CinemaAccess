// Your web app's Firebase configuration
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

(function() {
    emailjs.init("TfRysiTv4AqrtGYIt");
})();

const cart = {};
let allProducts = [];
let currentMovie = null;


function getMovieIdFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    const movieId = urlParams.get('movieId') || urlParams.get('movieIds') || urlParams.get('id');
    console.log(window.location.search);
    console.log(movieId);
    return movieId;
}


async function loadTicket() {
    const movieId = getMovieIdFromURL();

    if (!movieId) {
        document.getElementById('ticketContainer').innerHTML = '<div class="loading" style="color: #e50914;">No movie selected. Please go back and select a movie.</div>';
        return;
    }

    // If movie already loaded, just update UI (don't re-fetch)
    if (currentMovie && currentMovie.id === movieId) {
        renderTicket(currentMovie);
        return;
    }

    document.getElementById('ticketContainer').innerHTML = '<div class="loading">Loading ticket...</div>';

    // Try different Firebase paths
    const paths = [
        `showingNowMovies/${movieId}`,
        `Movies/${movieId}`,
        `comingSoonMovies/${movieId}`
    ];

    for (let path of paths) {
        try {
            console.log(`Trying Firebase path: ${path}`);
            let response = await fetch(`https://cinemaaccess-6710a-default-rtdb.firebaseio.com/${path}.json`);
            let movie = await response.json();

            if (movie && movie.title) {
                console.log('✅ Movie found at:', path, movie);

                // Store movie globally
                currentMovie = {
                    id: movieId,
                    title: movie.title,
                    price: parseFloat(movie.price) || 0,
                    poster: movie.poster || movie.image,
                    genre: movie.genre,
                    duration: movie.duration
                };

                // Create ticket product
                const ticketId = `ticket-${movieId}`;
                const ticketProduct = {
                    id: ticketId,
                    name: `${movie.title} - Ticket`,
                    price: currentMovie.price,
                    poster: currentMovie.poster,
                    type: 'ticket'
                };

                // Add or update in allProducts (check both id AND type to avoid duplicates)
                const existingIndex = allProducts.findIndex(p => p.id === ticketId && p.type === 'ticket');
                if (existingIndex === -1) {
                    allProducts.push(ticketProduct);
                } else {
                    allProducts[existingIndex] = ticketProduct;
                }

                renderTicket(currentMovie);
                return; // Success, exit function
            }
        } catch (error) {
            console.log(`❌ Path ${path} failed:`, error.message);
        }
    }

    // If we get here, movie not found in any path
    console.error('❌ Movie not found in any Firebase path. Movie ID:', movieId);
    document.getElementById('ticketContainer').innerHTML = `
        <div class="loading" style="color: #e50914;">
            Movie not found (ID: ${movieId})<br>
            <small style="font-size: 14px; color: #999;">Please check the movie ID or try selecting the movie again.</small>
        </div>
    `;
}

// Render ticket UI (separate from data fetching)
function renderTicket(movie) {
    const ticketId = `ticket-${movie.id}`;
    const quantity = cart[ticketId] || 0;

    document.getElementById('ticketContainer').innerHTML = `
        <div class="product-card">
            <div class="product-image">
                <img src="${movie.poster}" alt="${movie.title}">
            </div>
            <div class="product-info">
                <h2>${movie.title}</h2>
                ${movie.genre ? `<p class="movie-meta">${movie.genre}${movie.duration ? ' • ' + movie.duration : ''}</p>` : ''}
                <div class="product-price">₦${movie.price.toLocaleString()} per ticket</div>
                
                <div class="button-area">
                    <button class="btn-minus ${quantity === 0 ? 'hidden' : ''}" 
                            onclick="removeFromCart('${ticketId}')">−</button>
                    <span class="quantity ${quantity === 0 ? 'hidden' : ''}">${quantity}</span>
                    <button class="btn-plus" onclick="addToCart('${ticketId}')">+</button>
                </div>
            </div>
        </div>
    `;
}

// ============================================
// LOAD FOOD & DRINKS SECTION
// ============================================
async function foodDrinks() {
    document.querySelector('.foodcontainer').innerHTML = '<div class="loading">Loading food & drinks...</div>';

    try {
        let response = await fetch('https://cinemaaccess-6710a-default-rtdb.firebaseio.com/Food&Drinks.json');
        let data = await response.json();
        console.log('Food & Drinks data:', data);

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

        // FIXED: Clear old food items first, then add new ones (prevent duplicates)
        allProducts = allProducts.filter(p => p.type !== 'food');
        allProducts.push(...foodDrinksArray);

        // Display food items
        foodDrinksArray.forEach((foodObj, i) => {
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
                            <button class="btn-minus ${quantity === 0 ? 'hidden' : ''}" 
                                    onclick="removeFromCart('${foodObj.id}')">−</button>
                            <span class="quantity ${quantity === 0 ? 'hidden' : ''}">${quantity}</span>
                            <button class="btn-plus" onclick="addToCart('${foodObj.id}')">+</button>
                        </div>
                    </div>
                </div>
            `;
        });

    } catch (error) {
        console.error('Error loading food:', error);
        document.querySelector('.foodcontainer').innerHTML = '<div class="loading" style="color: #e50914;">Error loading food items</div>';
    }
}

// ============================================
// CART FUNCTIONS
// ============================================
function addToCart(productId) {
    if (!cart[productId]) {
        cart[productId] = 1;
    } else {
        cart[productId]++;
    }

    // FIXED: Only re-render the specific section, no full reload
    const product = allProducts.find(p => p.id === productId);
    if (product && product.type === 'ticket') {
        renderTicket(currentMovie); // Just update UI, don't re-fetch
    } else {
        // For food, just update the specific card instead of reloading everything
        updateFoodCard(productId);
    }

    updateCartTotal();
    showCheckout();
}

function removeFromCart(productId) {
    if (cart[productId]) {
        cart[productId]--;

        if (cart[productId] === 0) {
            delete cart[productId];
        }
    }

    // FIXED: Only re-render the specific section
    const product = allProducts.find(p => p.id === productId);
    if (product && product.type === 'ticket') {
        renderTicket(currentMovie);
    } else {
        updateFoodCard(productId);
    }

    updateCartTotal();

    if (Object.keys(cart).length === 0) {
        hideCheckout();
    }
}

// Update single food card (faster than reloading all)
function updateFoodCard(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    const quantity = cart[productId] || 0;
    const cards = document.querySelectorAll('.foodcontainer .product-card');

    // Find and update the specific card
    cards.forEach(card => {
        const cardButtons = card.querySelector('.button-area');
        if (cardButtons && cardButtons.innerHTML.includes(productId)) {
            cardButtons.innerHTML = `
                <button class="btn-minus ${quantity === 0 ? 'hidden' : ''}" 
                        onclick="removeFromCart('${productId}')">−</button>
                <span class="quantity ${quantity === 0 ? 'hidden' : ''}">${quantity}</span>
                <button class="btn-plus" onclick="addToCart('${productId}')">+</button>
            `;
        }
    });
}

function updateCartTotal() {
    let totalItems = 0;
    let totalPrice = 0;

    for (let productId in cart) {
        let product = allProducts.find(p => p.id === productId);
        if (product) {
            let quantity = cart[productId];
            totalItems += quantity;
            totalPrice += product.price * quantity;
        }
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

function showCheckout() {
    document.getElementById('checkoutSection').style.display = 'block';
}

function hideCheckout() {
    document.getElementById('checkoutSection').style.display = 'none';
}

function proceedPayment() {
    if (Object.keys(cart).length === 0) {
        alert('Your cart is empty!');
        return;
    }

    let ticketCount = 0;
    let foodCount = 0;

    for (let productId in cart) {
        let product = allProducts.find(p => p.id === productId);
        if (product) {
            if (product.type === 'ticket') {
                ticketCount += cart[productId];
            } else {
                foodCount += cart[productId];
            }
        }
    }

    let total = document.getElementById('checkoutTotal').textContent;
    let summary = `Order Summary:\n`;
    summary += `Tickets: ${ticketCount}\n`;
    summary += `Food & Drinks: ${foodCount}\n`;
    summary += `Total: ${total}\n\n`;
    summary += `Proceeding to payment...`;

    let userconfirm = confirm(summary);
    if (userconfirm) {
        return openModal()
    }
}

function openModal() {
    let modal = document.createElement('div');
    modal.id = 'emailModal';

    modal.style.cssText = `
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 100% !important;
        height: 100% !important;
        background: rgba(0, 0, 0, 0.95) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        z-index: 999999 !important;
    `;

    modal.innerHTML = `
        <div style="position: relative; background: #1a1a1a; padding: 40px; border-radius: 15px; width: 90%; max-width: 500px;">
            <button id="closeModalBtn" style="
                position: absolute;
                top: 15px;
                right: 15px;
                background: #e50914;
                border: none;
                color: white;
                font-size: 24px;
                width: 40px;
                height: 40px;
                border-radius: 50%;
                cursor: pointer;
                font-weight: bold;
            ">✕</button>
            
            <h2 style="color: white; margin-bottom: 30px;">Complete Booking</h2>
            
            <form class="reserve">
            <h5> Please fill in your name and email address so we can send your ticket to your email address</h5>
            <br>
                <div style="margin-bottom: 20px;">
                    <label style="color: #999; display: block; margin-bottom: 8px;">Full name</label>
                    <input id="fullname" type="text" placeholder="Sarafa Ogunmekpon"
                           style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid #333; background: #2a2a2a; color: white;">
                </div>

                <div style="margin-bottom: 20px;">
                    <label style="color: #999; display: block; margin-bottom: 8px;">Email address</label>
                    <input id="email" name="email" type="email" placeholder="ogunmekpon@example.com"
                           style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid #333; background: #2a2a2a; color: white;">
                </div>

                <div>
                    <button type="button" onclick="proceedToPayment()"
                            style="width: 100%; padding: 15px; background: #22c55e; border: none; color: white; font-size: 16px; font-weight: bold; border-radius: 8px; cursor: pointer;">
                        Done
                    </button>
                </div>
            </form>
        </div>
    `;

    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';

    document.getElementById('closeModalBtn').addEventListener('click', closeModal);

    modal.addEventListener('click', function (e) {
        if (e.target === modal) {
            closeModal();
        }
    });
}

function closeModal() {
    const modal = document.getElementById('emailModal'); 
    if (modal) {
        modal.remove();
        document.body.style.overflow = '';
    }
}

function proceedToPayment() {
    const fullname = document.getElementById('fullname').value;
    const email = document.getElementById('email').value;

    if (!fullname || !email) {
        alert('Please fill in all fields');
        return;
    }

    closeModal()
    
    paystackPayment(fullname, email);
}

function paystackPayment(fullname, email) {
    let totalPrice = 0;
    for (let productId in cart) {
        let product = allProducts.find(p => p.id === productId);
        if (product) {
            totalPrice += product.price * cart[productId];
        }
    }

    const reference = 'CIN-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9);

    const popup = PaystackPop.setup({
        key: 'pk_test_3198cbfad00c0964fc80ba081dbecfa42bf4960d',
        email: email,
        amount: Math.round(totalPrice * 100),
        ref: reference,
        onClose: () => {
            alert('Payment cancelled, you can always come back to complete your transaction');
        },
        callback: (response) => {
            let totalPrice = 0;
            for (let productId in cart) {
                let product = allProducts.find(p => p.id === productId);
                if (product) {
                    totalPrice += product.price * cart[productId];
                }
            }
            
            alert(`Your movie ticket payment was successful. Check your email: ${email} to see your movie ticket`);
            handlePaymentSuccess(response, fullname, email, totalPrice).then(() => {
                backToHome();
            });
        },
        onError: (error) => {
            alert("Error: ", error.message);
        }
    })


    popup.openIframe()
}


async function handlePaymentSuccess(response, fullname, email, totalPrice) {
    
    let orderItemsText = '';
    let orderItemsArray = [];
    
    for (let productId in cart) {
        let product = allProducts.find(p => p.id === productId);
        if (product) {
            let quantity = cart[productId];
            let itemTotal = product.price * quantity;
            
            let icon = product.type === 'ticket' ? '🎬' : '🍿';
            orderItemsText += `${icon} ${product.name} x${quantity} - ₦${itemTotal.toLocaleString()}\n`;
            
            orderItemsArray.push({
                id: product.id,
                name: product.name,
                type: product.type,
                quantity: quantity,
                price: product.price,
                total: itemTotal
            });
        }
    }

    // Email template parameters
    const templateParams = {
        customer_name: fullname,
        customer_email: email,
        reference: response.reference,
        total_amount: '₦' + totalPrice.toLocaleString(),
        order_items: orderItemsText,
        movie_title: currentMovie ? currentMovie.title : 'Cinema Ticket'
    };

    // Send email via EmailJS
    try {
        const emailResponse = await emailjs.send(
            'service_jffx0nb',
            'template_4yilclx',
            templateParams
        );
        
        console.log('✅ Email sent successfully!', emailResponse);
    } catch (error) {
        console.error('❌ Email failed to send:', error);
    }

    // Save order to Firebase
    try {
        const orderData = {
            reference: response.reference,
            customer: {
                name: fullname,
                email: email,
            },
            items: orderItemsArray,
            total: totalPrice,
            movie: currentMovie ? currentMovie.title : null,
            timestamp: Date.now(),
            date: new Date().toISOString()
        };

        await database.ref('orders/' + response.reference).set(orderData);
        console.log('✅ Order saved to Firebase');
    } catch (error) {
        console.error('❌ Error saving order:', error);
    }

    
}

function backToHome() {
    location.href = '../index.html'
}

window.addEventListener('DOMContentLoaded', function () {
    console.log('🎬 Page loaded, initializing booking page...');
    loadTicket();
    foodDrinks();
});

function returnToHomepage() {
    location.href = '../index.html'
}
function fooddrink() {
    location.href = './food&drink.html'
}
function theCube() {
    location.href = './thecube.html'
}
function login() {
    location.href = './login.html'
}