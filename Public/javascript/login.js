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
const auth = firebase.auth();

function login() {
    let email = document.getElementById('email').value.trim()
    let password = document.getElementById('password').value.trim()

    if (!email || !password) {
        alert('All fields are mandatory')
        return;
    }

    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            var user = userCredential.user;
            alert('login successful')
            location.href = './adminpage.html'

        })
        .catch((error) => {
            if (error.code === 'auth/user-not-found') {
                alert('No account found with this email. If you are trying to buy a movie ticket, proceed without logging in')
            } else if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
                alert('Invalid email or password. If you are trying to buy a movie ticket, proceed without logging in')
            } else {
                alert(error.message)
            }
        });
}
function goBackToHome() {
     location.href = '../index.html'
}