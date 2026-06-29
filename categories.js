const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html'; 

function parseJwt(token) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    } catch (e) { return null; }
}

const decodedToken = parseJwt(token);
if (decodedToken) {
    const emailKey = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress";
    document.getElementById('userEmail').textContent = decodedToken[emailKey] || 'User';
}

document.getElementById('logoutBtn').addEventListener('click', function() {
    localStorage.removeItem('token');
    window.location.href = 'login.html';
});

function escapeHtml(text) {
    return (text || '').replace(/'/g, "\\'").replace(/"/g, "&quot;");
}

async function fetchCategories() {
    showSpinner(); // بنشغل التحميل
    try {
        const response = await fetch('http://linkvaultapi.runasp.net/api/categories', {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.status === 401) {
            localStorage.removeItem('token');
            window.location.href = 'login.html';
            return;
        }

        const categories = await response.json();
        const tableBody = document.getElementById('categoriesTableBody');
        const emptyState = document.getElementById('emptyState');

        tableBody.innerHTML = '';

        if (categories.length === 0) {
            emptyState.classList.remove('d-none');
        } else {
            emptyState.classList.add('d-none');
            categories.forEach(category => {
                const tr = document.createElement('tr');
                const catName = category.name || category.categoryName;
                const catDesc = category.description || '';
                
                tr.innerHTML = `
                    <td>${catName}</td>
                    <td>${catDesc || '-'}</td>
                    <td>
                        <button class="btn btn-sm btn-warning" onclick="editCategory(${category.id}, '${escapeHtml(catName)}', '${escapeHtml(catDesc)}')">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="deleteCategory(${category.id})">Delete</button>
                    </td>
                `;
                tableBody.appendChild(tr);
            });
        }
    } catch (error) {
        showToast('Network error while loading categories.', 'danger');
    } finally {
        hideSpinner(); // بنقفل التحميل
    }
}

fetchCategories();

const categoryForm = document.getElementById('categoryForm');
let myModal = null;
const modalElement = document.getElementById('categoryModal');
if (modalElement) {
    myModal = new bootstrap.Modal(modalElement);
}

document.querySelector('[data-bs-target="#categoryModal"]').addEventListener('click', function() {
    document.getElementById('categoryId').value = '';
    document.getElementById('modalTitle').textContent = 'Add Category';
    categoryForm.reset();
});

window.editCategory = function(id, name, description) {
    document.getElementById('categoryId').value = id;
    document.getElementById('categoryName').value = name;
    document.getElementById('categoryDescription').value = description;
    document.getElementById('modalTitle').textContent = 'Edit Category';
    myModal.show();
};

window.deleteCategory = async function(id) {
    if (confirm('Are you sure you want to delete this category?')) {
        showSpinner(); // بنشغل التحميل
        try {
            const response = await fetch(`http://linkvaultapi.runasp.net/api/categories/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok || response.status === 204) {
                showToast('Category deleted successfully!', 'success'); // رسالة نجاح شيك
                fetchCategories();
            } else {
                const data = await response.json();
                showToast(data.message || 'Error deleting category.', 'danger'); // رسالة خطأ
            }
        } catch (error) {
            showToast('Network error while deleting.', 'danger');
        } finally {
            hideSpinner(); // بنقفل التحميل
        }
    }
};

categoryForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const id = document.getElementById('categoryId').value;
    const name = document.getElementById('categoryName').value;
    const description = document.getElementById('categoryDescription').value;

    const categoryData = {
        id: id ? parseInt(id) : 0,
        categoryName: name,
        description: description
    };

    let url = 'http://linkvaultapi.runasp.net/api/categories';
    let method = 'POST';

    if (id) {
        url = `http://linkvaultapi.runasp.net/api/categories/${id}`;
        method = 'PUT';
    }

    showSpinner(); // بنشغل التحميل
    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(categoryData)
        });

        if (response.ok) {
            categoryForm.reset();
            if (myModal) myModal.hide();
            
            const backdrops = document.querySelectorAll('.modal-backdrop');
            backdrops.forEach(backdrop => backdrop.remove());
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';

            showToast(id ? 'Category updated successfully!' : 'Category added successfully!', 'success');
            fetchCategories(); 
        } else {
            const data = await response.json();
            if (data.errors) {
                const firstErrorKey = Object.keys(data.errors)[0];
                showToast(data.errors[firstErrorKey][0], 'danger');
            } else if (data.message) {
                showToast(data.message, 'danger');
            } else {
                showToast('Error saving category.', 'danger');
            }
        }
    } catch (error) {
        showToast('Network error while saving.', 'danger');
    } finally {
        hideSpinner(); // بنقفل التحميل
    }
});