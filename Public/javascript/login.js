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


function switchPanel(panel) {
    document.getElementById('panelUser').classList.toggle('active', panel === 'user');
    document.getElementById('panelAdmin').classList.toggle('active', panel === 'admin');
    document.getElementById('toggleUser').classList.toggle('active', panel === 'user');
    document.getElementById('toggleAdmin').classList.toggle('active', panel === 'admin');
    clearMessages();
}

function switchMode(mode) {
    const isLogin = mode === 'login';
    document.getElementById('loginForm').style.display = isLogin ? 'block' : 'none';
    document.getElementById('signupForm').style.display = isLogin ? 'none' : 'block';
    document.getElementById('modeLogin').classList.toggle('active', isLogin);
    document.getElementById('modeSignup').classList.toggle('active', !isLogin);
    clearMessages();
}

function clearMessages() {
    ['userError', 'userSuccess', 'adminError'].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.classList.remove('show'); el.textContent = ''; }
    });
}

function showError(id, msg) {
    const el = document.getElementById(id);
    el.textContent = msg;
    el.classList.add('show');
}

function showSuccess(id, msg) {
    const el = document.getElementById(id);
    el.textContent = msg;
    el.classList.add('show');
}

function setLoading(btnId, loading, defaultText) {
    const btn = document.getElementById(btnId);
    if (loading) {
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Please wait...';
    } else {
        btn.disabled = false;
        btn.textContent = defaultText;
    }
}



function signupUser() {
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;

    clearMessages();

    if (!name) return showError('userError', 'Please enter your display name.');
    if (!email) return showError('userError', 'Please enter your email address.');
    if (!password || password.length < 6) return showError('userError', 'Password must be at least 6 characters.');

    setLoading('signupBtn', true, 'Create Account');

    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;

            // Update Firebase Auth display name
            return user.updateProfile({ displayName: name }).then(() => {
                return database.ref('users/' + user.uid).set({
                    name: name,
                    email: email,
                    createdAt: Date.now()
                });
            });
        })
        .then(() => {
            setLoading('signupBtn', false, 'Create Account');
            showSuccess('userSuccess', 'Account created! Redirecting...');
            setTimeout(() => {
                // Go back to where they came from, or home
                const redirect = sessionStorage.getItem('redirectAfterLogin');
                if (redirect) {
                    sessionStorage.removeItem('redirectAfterLogin');
                    location.href = redirect;
                } else {
                    location.href = '../index.html';
                }
            }, 1200);
        })
        .catch((error) => {
            setLoading('signupBtn', false, 'Create Account');
            if (error.code === 'auth/email-already-in-use') {
                showError('userError', 'An account with this email already exists. Try logging in.');
            } else if (error.code === 'auth/invalid-email') {
                showError('userError', 'Please enter a valid email address.');
            } else if (error.code === 'auth/weak-password') {
                showError('userError', 'Password is too weak. Use at least 6 characters.');
            } else {
                showError('userError', error.message);
            }
        });
}


function loginUser() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    clearMessages();

    if (!email) return showError('userError', 'Please enter your email address.');
    if (!password) return showError('userError', 'Please enter your password.');

    setLoading('loginBtn', true, 'Log In');

    auth.signInWithEmailAndPassword(email, password)
        .then(() => {
            setLoading('loginBtn', false, 'Log In');
            showSuccess('userSuccess', 'Logged in! Redirecting...');
            setTimeout(() => {
                const redirect = sessionStorage.getItem('redirectAfterLogin');
                if (redirect) {
                    sessionStorage.removeItem('redirectAfterLogin');
                    location.href = redirect;
                } else {
                    location.href = '../index.html';
                }
            }, 1200);
        })
        .catch((error) => {
            setLoading('loginBtn', false, 'Log In');
            if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
                showError('userError', 'No account found with this email. Please sign up.');
            } else if (error.code === 'auth/wrong-password') {
                showError('userError', 'Incorrect password. Please try again.');
            } else if (error.code === 'auth/too-many-requests') {
                showError('userError', 'Too many attempts. Please try again later.');
            } else {
                showError('userError', error.message);
            }
        });
}


function loginAdmin() {
    const email = document.getElementById('adminEmail').value.trim();
    const password = document.getElementById('adminPassword').value;

    clearMessages();

    if (!email || !password) return showError('adminError', 'Both fields are required.');

    setLoading('adminBtn', true, 'Sign In as Staff');

    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;

            return database.ref('admins/' + user.uid).once('value').then((snapshot) => {
                if (snapshot.exists()) {
                    setLoading('adminBtn', false, 'Sign In as Staff');
                    location.href = './adminpage.html';
                } else {
                    return auth.signOut().then(() => {
                        setLoading('adminBtn', false, 'Sign In as Staff');
                        showError('adminError', 'Access denied. This account does not have staff privileges.');
                    });
                }
            });
        })
        .catch((error) => {
            setLoading('adminBtn', false, 'Sign In as Staff');
            if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
                showError('adminError', 'Invalid email or password.');
            } else if (error.code === 'auth/wrong-password') {
                showError('adminError', 'Invalid email or password.');
            } else {
                showError('adminError', error.message);
            }
        });
}

function goBackToHome() {
    location.href = '../index.html';
}

document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    const userPanel = document.getElementById('panelUser');
    const adminPanel = document.getElementById('panelAdmin');

    if (userPanel.classList.contains('active')) {
        const loginVisible = document.getElementById('loginForm').style.display !== 'none';
        if (loginVisible) loginUser();
        else signupUser();
    } else if (adminPanel.classList.contains('active')) {
        loginAdmin();
    }
});