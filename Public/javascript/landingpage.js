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


let carouselState = {
    currentIndex: 0,
    moviesArray: [],
    autoPlayInterval: null
};

async function movieCarousel() {
    document.querySelector('.container').innerHTML = '<div style="text-align: center; padding: 50px 0;">Loading......</div>';
    try {
        let timeStamp = new Date().getTime();
        let response = await fetch('https://cinemaaccess-6710a-default-rtdb.firebaseio.com/Movies.json?t=' + timeStamp)
        let data = await response.json()
        console.log(data);
        document.querySelector('.container').innerHTML = ""

        carouselState.moviesArray = Object.keys(data).map(key => ({
            id: key,
            title: data[key].title,
            poster: data[key].poster,
            description: data[key].description
        }));

        carouselState.currentIndex = 0;

        function displayMovie() {
            let movie = carouselState.moviesArray[carouselState.currentIndex];

            document.querySelector('.container').innerHTML = `
    <section class="hero" style="background-image: url('${movie.poster}');">
        <div class="overlay"></div>
        <button class="carousel-nav carousel-nav-left" onclick="previousMovie()">❮</button>
        <button class="carousel-nav carousel-nav-right" onclick="nextMovie()">❯</button>
        <div class="hero-content">
            <div class="kicker">Now showing</div>
            <h1 class="title" id="movie-title">${movie.title}</h1>
            <p class="desc" id="movie-desc">${movie.description}</p>
            <div class="actions">
                <button class="btn primary" id="buy-ticket" onclick="goToMovieDetail('${movie.id}')" style="cursor: pointer;">Buy ticket</button>
            </div>
        </div>
    </section>
`;

        }

        displayMovie();

        // Clear existing interval if any
        if (carouselState.autoPlayInterval) {
            clearInterval(carouselState.autoPlayInterval);
        }

        // Auto-advance carousel every 8 seconds
        carouselState.autoPlayInterval = setInterval(function () {
            carouselState.currentIndex = (carouselState.currentIndex + 1) % carouselState.moviesArray.length;
            displayMovie();
        }, 8000);

    } catch (err) {
        console.log('Error:', err);
    }
}

// Navigation functions
function nextMovie() {
    carouselState.currentIndex = (carouselState.currentIndex + 1) % carouselState.moviesArray.length;
    clearInterval(carouselState.autoPlayInterval);
    displayMovieCarousel();
    // Restart auto-play
    carouselState.autoPlayInterval = setInterval(function () {
        carouselState.currentIndex = (carouselState.currentIndex + 1) % carouselState.moviesArray.length;
        displayMovieCarousel();
    }, 8000);
}

function previousMovie() {
    carouselState.currentIndex = (carouselState.currentIndex - 1 + carouselState.moviesArray.length) % carouselState.moviesArray.length;
    clearInterval(carouselState.autoPlayInterval);
    displayMovieCarousel();
    // Restart auto-play
    carouselState.autoPlayInterval = setInterval(function () {
        carouselState.currentIndex = (carouselState.currentIndex + 1) % carouselState.moviesArray.length;
        displayMovieCarousel();
    }, 8000);
}

function displayMovieCarousel() {
    let movie = carouselState.moviesArray[carouselState.currentIndex];

    document.querySelector('.container').innerHTML = `
    <section class="hero" style="background-image: url('${movie.poster}');">
        <div class="overlay"></div>
        <button class="carousel-nav carousel-nav-left" onclick="previousMovie()">❮</button>
        <button class="carousel-nav carousel-nav-right" onclick="nextMovie()">❯</button>
        <div class="hero-content">
            <div class="kicker">Now showing</div>
            <h1 class="title" id="movie-title">${movie.title}</h1>
            <p class="desc" id="movie-desc">${movie.description}</p>
            <div class="actions">
                <button class="btn primary" id="buy-ticket" onclick="goToMovieDetail('${movie.id}')" style="cursor: pointer;">Buy ticket</button>
            </div>
        </div>
    </section>
`;
}

movieCarousel();


async function movieGrid() {
    document.querySelector('.container2').innerHTML = '<div style="text-align: center; padding: 50px 0;">Loading......</div>';
    try {
        let response = await fetch('https://cinemaaccess-6710a-default-rtdb.firebaseio.com/showingNowMovies.json')
        let data = await response.json()
        console.log(data);
        document.querySelector('.container2').innerHTML = ''

        let moviesArray = Object.keys(data).map(key => ({
            id: key,
            title: data[key].title,
            poster: data[key].poster,
            genre: data[key].genre
        }));
        moviesArray.forEach((movie, i) => {
            document.querySelector('.container2').innerHTML += '<div class="wsk-cp-product" onclick="goToMovieDetails(\'' + movie.id + '\')" style="cursor: pointer;">' +
                    '<div class="wsk-cp-img">' +
                        '<img src="' + movie.poster + '" alt="' + movie.title + '" class="img-responsive" />' +
                    '</div>' +
                    '<div class="wsk-cp-text">' +
                        '<div class="title-product"><h3>' + movie.title + '</h3></div>' +
                        '<div class="description-prod">' +
                            '<div style="display:flex; align-content:center; width:120px; height:20px; border-radius:5px; background-color:black; color:white; padding-left:5px">' + movie.genre + '</div>' +
                        '</div>' +
                    '</div>' +
                '</div>';
        });
    } catch (error) {
        document.querySelector('.container2').innerHTML = '<div style="text-align:center; padding:50px 0;">Failed to load movies.</div>';
    }
}

movieGrid();

function goToMovieDetails(id) {
    location.href = './page/openmovie.html?id=' + id;
}

function goToMovieDetail(id) {
    location.href = './page/viewdetails.html?id=' + id;
}
function login() {
    location.href = './page/login.html'
}
function fooddrink() {
    location.href = './page/food&drink.html'
}
function theCube() {
    location.href = './page/thecube.html'
}
function theCubePage() {
    location.href = './page/thecube.html'
}


