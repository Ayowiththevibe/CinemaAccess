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
    return urlParams.get("id");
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
        days.push({
            value: date.toISOString().split('T')[0],
            display: `${date.toLocaleDateString('en-US', { weekday: 'short' })}, ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
        });
    }
    return days;
}

async function viewMovieDetails() {
    document.getElementById('movieContainers').innerHTML = '<div style="text-align:center;padding:50px 0;">Loading......</div>';
    const movieId = getMovieIdFromURL();

    if (!movieId) {
        document.getElementById('movieContainers').innerHTML = 'No movie selected';
        return;
    }

    try {
        let response = await fetch(`https://cinemaaccess-6710a-default-rtdb.firebaseio.com/showingNowMovies/${movieId}.json`);
        let movie = await response.json();

        const isComingSoon = movie.status === 'coming_soon';

        document.getElementById('movieContainers').innerHTML = `
            <div class="movie-detail-layout">
                <div class="movie-poster">
                    <div class="movie-contain"><img src="${movie.poster}" alt="${movie.title}"></div>
                    <button class="watch-trailer-btn" onclick="openTrailer('${movie.videoId}')">Watch trailer</button>
                </div>

                <div class="movie-info">
                    <h1>${movie.title}</h1>

                    ${isComingSoon ? `
                        <div style="display:inline-block;background:rgba(255,193,7,0.15);color:#ffc107;padding:6px 16px;border-radius:20px;font-size:13px;font-weight:600;margin-bottom:16px;">
                            🕐 Coming Soon
                        </div>
                    ` : ''}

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

                    ${isComingSoon ? `
                        <div style="background:rgba(255,193,7,0.08);border:1px solid rgba(255,193,7,0.2);border-radius:10px;padding:16px 20px;margin-top:20px;color:rgba(255,255,255,0.6);font-size:14px;">
                            This movie is not yet showing. Check back soon for booking dates.
                        </div>
                    ` : `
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
                    `}
                </div>
            </div>
        `;

        if (!isComingSoon) {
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
                if (this.value === today) removePassedShowtimes();
            });

            document.body.addEventListener('change', function (e) {
                if (e.target.id === 'state') {
                    const cinemaSelect = document.getElementById('cinema');
                    cinemaSelect.innerHTML = '<option value="">Select Cinema</option>';
                    if (cinemasByState[e.target.value]) {
                        cinemasByState[e.target.value].forEach(c => {
                            cinemaSelect.innerHTML += `<option value="${c}">${c}</option>`;
                        });
                        cinemaSelect.disabled = false;
                    } else {
                        cinemaSelect.disabled = true;
                    }
                }
            });
        }

    } catch (error) {
        console.error('Error:', error);
        document.getElementById('movieContainers').innerHTML = 'Error loading movie details';
    }
}

viewMovieDetails();

function openTrailer(videoId) {
    const existingModal = document.getElementById('trailerModal');
    if (existingModal) existingModal.remove();

    let modal = document.createElement('div');
    modal.id = 'trailerModal';
    modal.style.cssText = `
        position:fixed;top:0;left:0;width:100%;height:100%;
        background:rgba(0,0,0,0.95);display:flex;align-items:center;
        justify-content:center;z-index:999999;
    `;
    modal.innerHTML = `
        <div style="position:relative;width:80%;max-width:1000px;">
            <button id="closeTrailerBtn" style="
                position:absolute;top:-60px;right:0;background:#ff0000;
                border:none;color:white;font-size:30px;width:50px;height:50px;
                border-radius:50%;cursor:pointer;z-index:1000000;font-weight:bold;">✕</button>
            <div style="position:relative;width:100%;padding-bottom:56.25%;background:#000;">
                <iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1"
                    frameborder="0" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture"
                    allowfullscreen style="position:absolute;top:0;left:0;width:100%;height:100%;"></iframe>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    document.getElementById('closeTrailerBtn').addEventListener('click', closeTrailer);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeTrailer(); });
}

function closeTrailer() {
    const modal = document.getElementById('trailerModal');
    if (modal) { modal.remove(); document.body.style.overflow = ''; }
}

function removePassedShowtimes() {
    const select = document.getElementById("showtime");
    if (!select) return;
    const now = new Date();
    const showtimeMap = {
        "10:00 AM": { hour: 10, minute: 0 },
        "1:00 PM":  { hour: 13, minute: 0 },
        "4:00 PM":  { hour: 16, minute: 0 },
        "7:00 PM":  { hour: 19, minute: 0 },
    };
    select.querySelectorAll("option").forEach(option => {
        const show = showtimeMap[option.value];
        if (!show) return;
        if (show.hour < now.getHours() || (show.hour === now.getHours() && show.minute <= now.getMinutes())) {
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
    const state    = document.getElementById('state').value;
    const cinema   = document.getElementById('cinema').value;
    const showdate = document.getElementById('showdate').value;
    const showtime = document.getElementById('showtime').value;

    if (state === 'Select State' || !state)       { alert('Please select a state'); return; }
    if (cinema === 'Select Cinema' || !cinema)     { alert('Please select a cinema'); return; }
    if (showdate === 'Select Showdate' || !showdate) { alert('Please select a show date'); return; }
    if (showtime === 'Select Showtime' || !showtime) { alert('Please select a show time'); return; }

    const params = new URLSearchParams({ movieId: id, state, cinema, showdate, showtime });
    location.href = `./bookticket.html?${params.toString()}`;
}

function returnToHomepage() { location.href = '../index.html'; }
function fooddrink() { location.href = './food&drink.html'; }
function theCube() { location.href = './thecube.html'; }
function login() { location.href = './login.html'; }