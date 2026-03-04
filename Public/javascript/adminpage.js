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
const auth = firebase.auth();

function authenticateUser() {
    auth.onAuthStateChanged((user) => {
        if (user) {
            console.log('User authenticated:', user.uid);
        } else {
            location.href = './login.html';
        }
    });
}
authenticateUser()

async function orders(params) {
    document.getElementById('ordersTableBody').innerHTML = '<div style="text-align: center; padding: 50px 0;">Loading......</div>';
    try {
        let response = await fetch('https://cinemaaccess-6710a-default-rtdb.firebaseio.com/orders.json')
        let data = await response.json()

        document.getElementById('ordersTableBody').innerHTML = ''


        if (data) {
            let rows = ''

            for (let orderId in data) {
                const order = data[orderId];

                let itemsList = Object.values(order.items).map(item => item.name).join(', ');
                let row = `
                <tr>
                    <td>${orderId}</td>
                    <td>${order.customer.name}</td>
                    <td>${order.movie}</td>
                    <td>${itemsList}</td>
                    <td>${order.date}</td>
                    <td>${order.total}</td>
                </tr>
                `

                rows += row
                document.getElementById('ordersTableBody').innerHTML = rows
            }
        } else {
            document.getElementById('ordersTableBody').innerHTML = '<div style="text-align: center; padding: 50px 0;">No orders yet</div>';
        }
    } catch (error) {
        document.getElementById('ordersTableBody').innerHTML = '<div style="text-align: center; padding: 50px 0;">Error displaying orders, please refresh</div>';
    }
}
orders()

async function requests() {
    document.getElementById('cubeRequestsTableBody').innerHTML = '<div style="text-align: center; padding: 50px 0;">Loading......</div>';
    try {
        let response = await fetch('https://cinemaaccess-6710a-default-rtdb.firebaseio.com/requests.json')
        let data = await response.json()

        document.getElementById('cubeRequestsTableBody').innerHTML = ''


        if (data) {
            let rows = ''

            for (let requestId in data) {
                const request = data[requestId];

                let row = `
                <tr>
                    <td>${requestId}</td>
                    <td>${request.name}</td>
                    <td>${request.phoneNumber}</td>
                    <td>${request.emailAddy}</td>
                    <td>${request.timeStamp}</td>
                    <td>${request.request}</td>
                </tr>
                `
                rows += row
                document.getElementById('cubeRequestsTableBody').innerHTML = rows
            }
        } else {
            document.getElementById('cubeRequestsTableBody').innerHTML = '<div style="text-align: center; padding: 50px 0;">No requests yet</div>';
        }
    } catch (error) {
        document.getElementById('cubeRequestsTableBody').innerHTML = '<div style="text-align: center; padding: 50px 0;">Error displaying orders, please refresh</div>';
    }
}
requests()



function openAddMovieModal() {
    document.getElementById('addMovieModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeAddMovieModal() {
    document.getElementById('addMovieModal').classList.remove('active');
    document.body.style.overflow = 'auto';
    document.getElementById('addMovieForm').reset();
}



document.getElementById('addMovieForm').addEventListener('submit', function (e) {
    e.preventDefault();

    const movieName = document.getElementById('movieName').value;
    const movieGenre = document.getElementById('movieGenre').value;
    const movieDescription = document.getElementById('movieDescription').value;
    const movieImageUrl = document.getElementById('movieImage').value;

    try {
        movieData = {
        title: movieName,
        genre: movieGenre,
        description: movieDescription,
        poster: movieImageUrl
    }
    
    database.ref('showingNowMovies').push(movieData);
    alert('Movie added successfully!');
    closeAddMovieModal();
    movies();
    } catch (error) {
        alert('Error adding movie: ' + error.message);
    }
});

function logout() {
    let iWanttoLogOut = confirm('Are you sure you want to logout?') 
        if (iWanttoLogOut) {
        firebase.auth().signOut().then(() => {
            location.href = './login.html'
        }).catch((error) => {
            alert(error.message)
        });
    }
}

// Close modal when clicking outside
window.onclick = function (event) {
    const modal = document.getElementById('addMovieModal');
    if (event.target === modal) {
        closeAddMovieModal();
    }
}

async function movies() {
    document.getElementById('moviesGrid').innerHTML = '<div style="text-align: center; padding: 50px 0;">Loading movies......</div>';
    try {
        let response = await fetch('https://cinemaaccess-6710a-default-rtdb.firebaseio.com/showingNowMovies.json')
        let data = await response.json()

        document.getElementById('moviesGrid').innerHTML = ''


        if (data) {
            let movieCollage = ''

            for (let movieId in data) {
                const movie = data[movieId];

                let movieCard = `
                <div class="movie-card">
                        <img src="${movie.poster || 'placeholder.jpg'}" alt="${movie.title}">
                        <div class="movie-card-content">
                            <h3>${movie.title}</h3>
                            <div class="genre">${movie.genre}</div>
                            <div class="actions">
                                
                                <button class="btn" onclick="deleteMovie('${movieId}')">Delete</button>
                            </div>
                        </div>
                    </div>
                `
                movieCollage += movieCard
                document.getElementById('moviesGrid').innerHTML = movieCollage
            }
        } else {
            document.getElementById('moviesGrid').innerHTML = `
            <div class="empty-state">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                    </svg>
                    <p>No movies added yet. Click "Add Movie" to get started.</p>
                </div>
            `;
        }
    } catch (error) {
        document.getElementById('cubeRequestsTableBody').innerHTML = '<div style="text-align: center; padding: 50px 0;">Error displaying orders, please refresh</div>';
    }
}
movies()

function deleteMovie(movieId){
    let canDelete = confirm('Are you sure you want to delete movie?')
    
    if (canDelete) {
        firebase.database().ref(`showingNowMovies/${movieId}`).remove()
            .then(() => {
                alert('Movie deleted successfully!');
                movies(); 
            })
            .catch((error) => {
                alert('Error deleting movie: ' + error.message);
            });
    }
}