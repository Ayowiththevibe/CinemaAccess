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

// AUTH GATE
auth.onAuthStateChanged((user) => {
    if (!user) { location.href = './login.html'; return; }
    database.ref('admins/' + user.uid).once('value')
        .then((snapshot) => {
            if (!snapshot.exists()) {
                alert('Access denied. You are not an admin.');
                auth.signOut().then(() => location.href = './login.html');
            }
        })
        .catch(() => console.warn('Could not verify admin status.'));
});

// ORDERS
async function orders() {
    const tbody = document.getElementById('ordersTableBody');
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:40px;color:rgba(255,255,255,0.4);">Loading...</td></tr>';
    try {
        let response = await fetch('https://cinemaaccess-6710a-default-rtdb.firebaseio.com/orders.json');
        let data = await response.json();
        if (!data) { tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:40px;color:rgba(255,255,255,0.4);">No orders yet</td></tr>'; return; }
        let allOrders = [];
        for (let uid in data) { for (let ref in data[uid]) { allOrders.push(data[uid][ref]); } }
        allOrders.sort((a, b) => b.timestamp - a.timestamp);
        if (allOrders.length === 0) { tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:40px;">No orders yet</td></tr>'; return; }
        let rows = '';
        allOrders.forEach(order => {
            const itemsList = order.items ? Object.values(order.items).map(i => i.name + ' x' + i.quantity).join(', ') : '-';
            const seats = order.seats ? order.seats.map(s => s.replace('seat_', 'S')).join(', ') : (order.seat ? order.seat.replace('seat_', 'S') : '-');
            const showtime = order.showtime ? (order.showtime.cinema || '') + ', ' + (order.showtime.state || '') + '<br><small>' + (order.showtime.date || '') + ' ' + (order.showtime.time || '') + '</small>' : '-';
            const date = order.date ? new Date(order.date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
            const customerName = order.customer ? order.customer.name : '-';
            const customerEmail = order.customer ? '<br><small style="color:rgba(255,255,255,0.4)">' + order.customer.email + '</small>' : '';
            rows += '<tr><td><small style="font-family:monospace;color:rgba(255,255,255,0.5)">' + (order.reference || '-') + '</small></td><td>' + customerName + customerEmail + '</td><td>' + (order.movie || '-') + '</td><td style="color:#e8ff47;font-weight:600">' + seats + '</td><td>' + showtime + '</td><td>' + itemsList + '</td><td>' + date + '</td><td style="font-weight:700;color:#4caf50">&#8358;' + (order.total || 0).toLocaleString() + '</td></tr>';
        });
        tbody.innerHTML = rows;
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:40px;color:#e50914;">Error loading orders. Please refresh.</td></tr>';
    }
}
orders();

// CUBE REQUESTS
async function requests() {
    const tbody = document.getElementById('cubeRequestsTableBody');
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:rgba(255,255,255,0.4);">Loading...</td></tr>';
    try {
        let response = await fetch('https://cinemaaccess-6710a-default-rtdb.firebaseio.com/requests.json');
        let data = await response.json();
        if (!data) { tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;">No requests yet</td></tr>'; return; }
        let rows = '';
        for (let id in data) {
            const r = data[id];
            rows += '<tr><td><small style="font-family:monospace;color:rgba(255,255,255,0.4)">' + id + '</small></td><td>' + (r.name||'-') + '</td><td>' + (r.phoneNumber||'-') + '</td><td>' + (r.emailAddy||'-') + '</td><td>' + (r.timeStamp||'-') + '</td><td>' + (r.request||'-') + '</td></tr>';
        }
        tbody.innerHTML = rows;
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:#e50914;">Error loading requests.</td></tr>';
    }
}
requests();

// MOVIES
async function movies() {
    document.getElementById('moviesGrid').innerHTML = '<div style="text-align:center;padding:50px;color:rgba(255,255,255,0.4);">Loading movies...</div>';
    try {
        let response = await fetch('https://cinemaaccess-6710a-default-rtdb.firebaseio.com/showingNowMovies.json');
        let data = await response.json();
        if (!data) {
            document.getElementById('moviesGrid').innerHTML = '<div class="empty-state"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" /></svg><p>No movies added yet.</p></div>';
            return;
        }
        let html = '';
        for (let movieId in data) {
            const m = data[movieId];
            const isComingSoon = m.status === 'coming_soon';
            const statusBadge = isComingSoon
                ? '<span style="background:rgba(255,193,7,0.15);color:#ffc107;padding:2px 8px;border-radius:10px;font-size:11px;">Coming Soon</span>'
                : '<span style="background:rgba(76,175,80,0.15);color:#4caf50;padding:2px 8px;border-radius:10px;font-size:11px;">Now Showing</span>';
            html += '<div class="movie-card"><img src="' + (m.poster||'') + '" alt="' + m.title + '"><div class="movie-card-content"><h3>' + m.title + '</h3><div class="genre">' + (m.genre||'-') + '</div><div style="margin-bottom:8px;">' + statusBadge + '</div>' + (m.price ? '<div style="color:#e8ff47;font-size:13px;margin-bottom:8px;">&#8358;' + parseFloat(m.price).toLocaleString() + '</div>' : '') + '<div class="actions"><button class="btn" onclick="openEditMovieModal(\'' + movieId + '\')">Edit</button><button class="btn" onclick="deleteMovie(\'' + movieId + '\')">Delete</button></div></div></div>';
        }
        document.getElementById('moviesGrid').innerHTML = html;
    } catch (error) {
        document.getElementById('moviesGrid').innerHTML = '<div style="text-align:center;padding:50px;color:#e50914;">Error loading movies.</div>';
    }
}
movies();

// POSTER PREVIEW
let previewTimeout = null;
function previewPoster(url) {
    clearTimeout(previewTimeout);
    const preview = document.getElementById('posterPreview');
    const img = document.getElementById('posterPreviewImg');
    const error = document.getElementById('posterPreviewError');
    if (!url || !url.trim()) { preview.style.display = 'none'; return; }
    previewTimeout = setTimeout(() => {
        preview.style.display = 'block'; error.style.display = 'none'; img.style.display = 'block'; img.src = url;
        img.onload = () => { error.style.display = 'none'; img.style.display = 'block'; };
        img.onerror = () => { img.style.display = 'none'; error.style.display = 'block'; };
    }, 600);
}

// ADD / EDIT MOVIE
let editingMovieId = null;

function openAddMovieModal() {
    editingMovieId = null;
    document.getElementById('modalTitle').textContent = 'Add New Movie';
    document.getElementById('modalSubmitBtn').textContent = 'Add Movie';
    document.getElementById('addMovieForm').reset();
    document.getElementById('posterPreview').style.display = 'none';
    document.getElementById('addMovieModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function openEditMovieModal(movieId) {
    database.ref('showingNowMovies/' + movieId).once('value').then(function(snapshot) {
        const movie = snapshot.val();
        if (!movie) { alert('Could not load movie data.'); return; }
        editingMovieId = movieId;
        document.getElementById('modalTitle').textContent = 'Edit Movie';
        document.getElementById('modalSubmitBtn').textContent = 'Save Changes';
        document.getElementById('movieName').value = movie.title || '';
        document.getElementById('movieGenre').value = movie.genre || '';
        document.getElementById('movieStatus').value = movie.status || 'now_showing';
        document.getElementById('movieDescription').value = movie.description || '';
        document.getElementById('movieImage').value = movie.poster || '';
        document.getElementById('movieTrailer').value = movie.videoId || '';
        document.getElementById('moviePrice').value = movie.price || '';
        if (movie.poster) previewPoster(movie.poster);
        document.getElementById('addMovieModal').classList.add('active');
        document.body.style.overflow = 'hidden';
    });
}

function closeAddMovieModal() {
    document.getElementById('addMovieModal').classList.remove('active');
    document.body.style.overflow = 'auto';
    document.getElementById('addMovieForm').reset();
    document.getElementById('posterPreview').style.display = 'none';
    editingMovieId = null;
}

document.getElementById('addMovieForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const title = document.getElementById('movieName').value.trim();
    const genre = document.getElementById('movieGenre').value;
    const status = document.getElementById('movieStatus').value;
    const desc = document.getElementById('movieDescription').value.trim();
    const poster = document.getElementById('movieImage').value.trim();
    const videoId = document.getElementById('movieTrailer').value.trim();
    const price = document.getElementById('moviePrice').value.trim();
    if (!title || !genre || !status || !poster) { alert('Please fill in all required fields.'); return; }
    let cleanVideoId = videoId;
    if (videoId.includes('youtube.com') || videoId.includes('youtu.be')) {
        const match = videoId.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
        if (match) cleanVideoId = match[1];
    }
    const movieData = { title, genre, status, description: desc, poster, videoId: cleanVideoId || '', price: parseFloat(price) || 0 };
    if (editingMovieId) {
        database.ref('showingNowMovies/' + editingMovieId).update(movieData)
            .then(function() { alert('Movie updated successfully!'); closeAddMovieModal(); movies(); })
            .catch(function(err) { alert('Error updating: ' + err.message); });
    } else {
        database.ref('showingNowMovies').push(movieData)
            .then(function() { alert('Movie added successfully!'); closeAddMovieModal(); movies(); })
            .catch(function(err) { alert('Error adding: ' + err.message); });
    }
});

// DELETE MOVIE
function deleteMovie(movieId) {
    if (confirm('Are you sure you want to delete this movie?')) {
        database.ref('showingNowMovies/' + movieId).remove()
            .then(() => { alert('Movie deleted successfully!'); movies(); })
            .catch((err) => { alert('Error: ' + err.message); });
    }
}

// LOGOUT
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        auth.signOut().then(() => location.href = './login.html').catch((err) => alert(err.message));
    }
}

window.onclick = function(event) {
    if (event.target === document.getElementById('addMovieModal')) closeAddMovieModal();
};