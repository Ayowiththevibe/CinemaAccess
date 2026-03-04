// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDenSLU1RCWSP54VduQo6ho6QTQEjHSBiI",
    authDomain: "cinemaaccess-6710a.firebaseapp.com",
    projectId: "cinemaaccess-6710a",
    storageBucket: "cinemaaccess-6710a.firebasestorage.app",
    messagingSenderId: "335112057413",
    appId: "1:335112057413:web:dc78687c0f93567493a92c"
};

const app = firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// Cart management
const cart = {};
let allProducts = [];

async function foodDrinks() {
    document.querySelector('.foodcontainer').innerHTML = 'loading....'
    try {
        let response = await fetch('https://cinemaaccess-6710a-default-rtdb.firebaseio.com/Food&Drinks.json')
        let data = await response.json()
        console.log(data);
        document.querySelector('.foodcontainer').innerHTML = ''

        let foodDrinksArray = Object.keys(data).map(key => ({
            id: key,
            name: data[key].name,
            price: data[key].price,
            poster: data[key].poster
        }));
        
       
        allProducts = foodDrinksArray;
        
        foodDrinksArray.forEach((foodObj, i) => {
            let quantity = cart[foodObj.id] || 0;
            document.querySelector('.foodcontainer').innerHTML += `
                <div class="product-card">
                    <div class="product-image">
                        <div class="food-contain"><img src="${foodObj.poster}" alt="${foodObj.name}"></div>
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
            `
        })
    } catch (error) {
        console.log(error.message);
    }
}

function addToCart(productId) {
    if (!cart[productId]) {
        cart[productId] = 1;
    } else {
        cart[productId]++;
    }
    
    foodDrinks();
    updateCartTotal();
    showCheckout();
}

function removeFromCart(productId) {
    cart[productId]--;
    
    if (cart[productId] === 0) {
        delete cart[productId];
    }
    
    foodDrinks();
    updateCartTotal();
    
    if (Object.keys(cart).length === 0) {
        hideCheckout();
    }
}

function updateCartTotal() {
    let totalItems = 0;
    let totalPrice = 0;
    
    for (let productId in cart) {
        let product = allProducts.find(p => p.id === productId);
        let quantity = cart[productId];
        
        totalItems += quantity;
        totalPrice += product.price * quantity;
    }
    
    updateCheckoutSection(totalPrice);
}

function updateCheckoutSection(totalPrice) {
    let cartItemsDiv = document.getElementById('cartItems');
    cartItemsDiv.innerHTML = '';
    
    for (let productId in cart) {
        let product = allProducts.find(p => p.id === productId);
        let quantity = cart[productId];
        let itemTotal = product.price * quantity;
        
        cartItemsDiv.innerHTML += `
            <div class="cart-item-row">
                <span>${product.name}</span>
                <span class="cart-item-quantity">x${quantity}</span>
                <span style="font-weight:bold">₦${itemTotal.toLocaleString()}</span>
            </div>
        `;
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
    
    let total = document.getElementById('checkoutTotal').textContent;
    alert('Sorry, you cannot buy food or drinks without buying a movie ticket');
}
foodDrinks()

function theCube() {
    location.href = './thecube.html'
}
function returnToHomepage() {
    location.href = '../index.html'
}
function login() {
    location.href = './login.html'
}