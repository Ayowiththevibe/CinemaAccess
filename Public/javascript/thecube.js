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

function sendRequest() {

    let fullName = document.getElementById("fullname").value.trim()
    let phoneNo = document.getElementById("phone").value.trim()
    let email = document.getElementById("email").value.trim()
    let request = document.getElementById("request").value.trim()
    let sendButton = document.getElementById("sendbutton")

    if (!fullName || !phoneNo || !email || !request) {
        alert('Ensure to input all fields so we can know how to attend to your request')
        return;
    }

    let requestId = Date.now()

    let requestObj = {
        name: fullName,
        phoneNumber: phoneNo,
        emailAddy: email,
        request: request,
        timeStamp: new Date().toISOString()
    }
    sendButton.innerHTML = "Loading....."
    sendButton.disabled = true;

    database.ref('requests/' + requestId).set(requestObj)

        .then(() => {
            alert("Your request has been successfully sent! keep an eye on the email you attached, you will get a response within 24hours");
            sendButton.innerHTML = "Send request"
            sendButton.disabled = false;

            document.getElementById("fullname").value = "";
            document.getElementById("phone").value = "";
            document.getElementById("email").value = "";
            document.getElementById("request").value = "";
        })
        .catch((error) => {
            alert("Error: " + error.message);
        });
}
function fooddrink() {
    location.href = './food&drink.html'
}
function returnToHomepage() {
    location.href = '../index.html'
}