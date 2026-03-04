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

function getMovieIdFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    const movieId = urlParams.get("id");
    return movieId;
}

const cinemasByState = {
    "Lagos": ["Lekki", "Surulere", "Victoria Island", "Ikeja"],
    "Abuja": ["Gwagalada", "Kubwa", "Wuse", "Garki"],
    "Ibadan": ["Dugbe", "Samonda", "Bodija", "Ring Road"]
};

function getNext7Days() {
    const days = [];
    const today = new Date();

    for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const monthDay = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

        days.push({
            value: date.toISOString().split('T')[0],
            display: `${dayName}, ${monthDay}`
        });
    }
    return days;
}

async function viewMovieDetails(index) {
    document.getElementById('movieContainers').innerHTML = '<div style="text-align: center; padding: 50px 0;">Loading......</div>';
    let movieId = getMovieIdFromURL()
    
    console.log('Fetch URL:', `https://cinemaaccess-6710a-default-rtdb.firebaseio.com/showingNowMovies/${movieId}.json`);

    if (!movieId) {
        document.getElementById('movieContainers').innerHTML = "No movie selected"
        return;
    }

    try {
        let response = await fetch(`https://cinemaaccess-6710a-default-rtdb.firebaseio.com/showingNowMovies/${movieId}.json`)
        let movie = await response.json()
        console.log(movie);

        document.getElementById('movieContainers').innerHTML = `
         <div class="movie-detail-layout">
                <div class="movie-poster">
                    <div class="movie-contain"><img src="${movie.poster}" alt="${movie.title}"></div>
                    <button class="watch-trailer-btn" onclick="openTrailer('${movie.videoId}')">Watch trailer</button>
                </div>
                
                <div class="movie-info">
                    <h1>${movie.title}</h1>
                    
                    <div class="section">
                        <h3>SYNOPSIS</h3>
                        <p>${movie.description || 'No description available'}</p>
                    </div>
                    
                    <div class="section">
                        <h3>CAST</h3>
                        <div class="cast-grid">
                            ${movie.cast ? movie.cast.map(actor => `
                                <div class="cast-member">
                                    <img src="${actor.poster}" alt="${actor.name}">
                                    <p>${actor.name}</p>
                                </div>
                            `).join('') : 'Cast information not available'}
                        </div>
                    </div>
                    
                    <div class="section">
                        <h3>GENRE</h3>
                        <div class="genre-tags">
                            <span class="genre-tag">${movie.genre}</span>
                        </div>
                    </div>
                    
                    <div class="section">
                        <h3>SELECT PREFERRED LOCATION AND SHOW TIME</h3>
                        
                        <div class="selectors">
                            <select id="state">
                                <option>Select State</option>
                                <option>Lagos</option>
                                <option>Abuja</option>
                                <option>Ibadan</option>
                            </select>
                            <select id="cinema">
                                <option>Select Cinema</option>
                                <option>Lekki</option>
                                <option>Surulere</option>
                                <option>Dugbe</option>
                                <option>Samonda</option>
                                <option>Gwagalada</option>
                                <option>Kubwa</option>
                            </select>
                            <select id="showdate">
                                <option>Select Showdate</option>
                                 ${getNext7Days().map(day => `<option value="${day.value}">${day.display}</option>`).join('')}
                            </select>
                            <select id="showtime">
                                <option>Select Showtime</option>
                                <option value="10:00 AM">10:00 AM</option>
                                <option value="1:00 PM">1:00 PM</option>
                                <option value="4:00 PM">4:00 PM</option>
                                <option value="7:00 PM">7:00 PM</option>
                            </select>
                        </div>
                    </div>
                    
                    <button class="btn-book" onclick="bookTicket('${movieId}')">Book Tickets</button>
                </div>
            </div>
        `;

        removePassedShowtimes();

        document.getElementById('showdate').addEventListener('change', function () {
            const today = new Date().toISOString().split('T')[0];
            const showtimeSelect = document.getElementById('showtime');

            showtimeSelect.disabled = false;
            showtimeSelect.innerHTML = `
                <option>Select Showtime</option>
                <option value="10:00 AM">10:00 AM</option>
                <option value="1:00 PM">1:00 PM</option>
                <option value="4:00 PM">4:00 PM</option>
                <option value="7:00 PM">7:00 PM</option>
            `;

            if (this.value === today) {
                removePassedShowtimes();
            }
        });
        
        document.body.addEventListener('change', function(e) {
            if (e.target.id === 'state' || e.target.id === 'bookingState') {
                const stateValue = e.target.value;
                const cinemaId = e.target.id === 'state' ? 'cinema' : 'bookingCinema';
                const cinemaSelect = document.getElementById(cinemaId);
                
                if (cinemaSelect) {
                    cinemaSelect.innerHTML = '<option value="">Select Cinema</option>';
                    
                    if (stateValue && cinemasByState[stateValue]) {
                        cinemasByState[stateValue].forEach(cinema => {
                            cinemaSelect.innerHTML += `<option value="${cinema}">${cinema}</option>`;
                        });
                        cinemaSelect.disabled = false;
                    } else {
                        cinemaSelect.disabled = true;
                    }
                }
            }
        });   
        
        let bookBtn = document.querySelector('.btn-book') 
        if (!movie.description || movie.description === 'No description available') {
            bookBtn.disabled = true;
        }

    } catch (error) {
        console.error('Error details:', error);
        document.getElementById('movieContainers').innerHTML = 'Error loading movie details';
    }
}

viewMovieDetails()

function openTrailer(videoId) {
    console.log('Opening trailer with videoId:', videoId);

    const existingModal = document.getElementById('trailerModal');
    if (existingModal) {
        existingModal.remove();
    }

    let modal = document.createElement('div');
    modal.id = 'trailerModal';
    modal.className = 'trailer-modal';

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
        <div style="position: relative; width: 80%; max-width: 1000px;">
            <button id="closeTrailerBtn" style="
                position: absolute;
                top: -60px;
                right: 0;
                background: #ff0000;
                border: none;
                color: white;
                font-size: 30px;
                width: 50px;
                height: 50px;
                border-radius: 50%;
                cursor: pointer;
                z-index: 1000000;
                font-weight: bold;
            ">✕</button>
            
            <div style="position: relative; width: 100%; padding-bottom: 56.25%; background: #000;">
                <iframe 
                    src="https://www.youtube.com/embed/${videoId}?autoplay=1" 
                    frameborder="0" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowfullscreen
                    style="position: absolute; top: 0; left: 0; width: 100%; height: 100%;">
                </iframe>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden'; 

    console.log('Modal created and appended');

   
    document.getElementById('closeTrailerBtn').addEventListener('click', closeTrailer);

    
    modal.addEventListener('click', function (e) {
        if (e.target === modal) {
            closeTrailer();
        }
    });
}

function closeTrailer() {
    const modal = document.getElementById('trailerModal');
    if (modal) {
        modal.remove();
        document.body.style.overflow = '';
    }
}

function removePassedShowtimes() {
  const select = document.getElementById("showtime");
  const now = new Date();

  const showtimeMap = {
    "10:00 AM": { hour: 10, minute: 0 },
    "1:00 PM":  { hour: 13, minute: 0 },
    "4:00 PM":  { hour: 16, minute: 0 },
    "7:00 PM":  { hour: 19, minute: 0 },
  };

  const options = select.querySelectorAll("option");

  options.forEach(option => {
    const show = showtimeMap[option.value];
    if (!show) return; 

    const showHasPassed =
      show.hour < now.getHours() ||
      (show.hour === now.getHours() && show.minute <= now.getMinutes());

    if (showHasPassed) {
      option.remove();
    }
  });

  const remaining = select.querySelectorAll("option[value]");
  if (remaining.length === 0) {
    select.innerHTML = "<option>No more shows today</option>";
    select.disabled = true;
  }
}



function bookTicket(id) {
    const state = document.getElementById('state').value;
    const cinema = document.getElementById('cinema').value;
    const showdate = document.getElementById('showdate').value;
    const showtime = document.getElementById('showtime').value;
    
    if (state === 'Select State' || !state) {
        alert('Please select a state');
        return;
    }
    if (cinema === 'Select Cinema' || !cinema) {
        alert('Please select a cinema');
        return;
    }
    if (showdate === 'Select Showdate' || !showdate) {
        alert('Please select a show date');
        return;
    }
    if (showtime === 'Select Showtime' || !showtime) {
        alert('Please select a show time');
        return;
    }
    
    
    location.href = `./bookticket.html?movieId=${id}`;
}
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