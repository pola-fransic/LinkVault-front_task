const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const errorMessage = document.getElementById('errorMessage');

loginForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const loginData = {
        email: emailInput.value,
        password: passwordInput.value
    };

    try {
        const response = await fetch('http://linkvaultapi.runasp.net/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(loginData)
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            window.location.href = 'categories.html'; 
        } else {
            errorMessage.textContent = data.message || 'Invalid email or password';
        }
    } catch (error) {
        errorMessage.textContent = 'Network error, please try again later.';
    }
});