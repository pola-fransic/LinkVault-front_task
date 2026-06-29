const registerForm = document.getElementById('registerForm');
const nameInput = document.getElementById('fullName');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const errorMessage = document.getElementById('errorMessage');

registerForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const nameParts = nameInput.value.trim().split(' ');
    const fName = nameParts[0];
    const lName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : fName;

    const registerData = {
        firstName: fName,
        lastName: lName,
        email: emailInput.value,
        password: passwordInput.value
    };

    try {
        const response = await fetch('http://linkvaultapi.runasp.net/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(registerData)
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            window.location.href = 'categories.html'; 
        } else {
            if (data.errors) {
                const firstErrorKey = Object.keys(data.errors)[0];
                errorMessage.textContent = data.errors[firstErrorKey][0];
            } else if (data.message) {
                errorMessage.textContent = data.message;
            } else {
                errorMessage.textContent = 'Registration failed. Please check your data.';
            }
        }
    } catch (error) {
        errorMessage.textContent = 'Network error, please try again later.';
    }
});