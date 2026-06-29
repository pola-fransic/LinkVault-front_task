const token = localStorage.getItem('token');
if (!token) {
    window.location.href = 'login.html'; 
}

function parseJwt(token) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    } catch (e) {
        return null;
    }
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

let categoriesList = [];
let bookmarksList = []; 

async function loadCategories() {
    try {
        const response = await fetch('http://linkvaultapi.runasp.net/api/categories', {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            categoriesList = await response.json();
            const filterSelect = document.getElementById('filterCategory');
            const formSelect = document.getElementById('bookmarkCategory');
            
            filterSelect.innerHTML = '<option value="">All Categories</option>';
            formSelect.innerHTML = '';
            
            if (categoriesList.length === 0) {
                // لو مفيش أقسام هيعرضلك الرسالة دي بدل ما يسيبها فاضية
                formSelect.innerHTML = '<option value="" disabled selected>No categories found! Add one in Categories page.</option>';
            } else {
                categoriesList.forEach(cat => {
                    const catName = cat.name || cat.categoryName;
                    // تعديل عشان نتأكد إننا بنسحب الـ ID صح
                    const catId = cat.id || cat.categoryId; 
                    filterSelect.innerHTML += `<option value="${catId}">${catName}</option>`;
                    formSelect.innerHTML += `<option value="${catId}">${catName}</option>`;
                });
            }
        }
    } catch (error) {
        console.error('Error loading categories');
    }
}

function getCategoryName(id) {
    const category = categoriesList.find(c => c.id === id || c.categoryId === id);
    return category ? (category.name || category.categoryName) : 'Unknown';
}

async function fetchBookmarks() {
    try {
        let url = 'http://linkvaultapi.runasp.net/api/bookmarks';
        const params = new URLSearchParams();
        
        const searchVal = document.getElementById('filterSearch').value;
        const categoryVal = document.getElementById('filterCategory').value;
        
        if (searchVal) params.append('search', searchVal);
        if (categoryVal) params.append('categoryId', categoryVal);
        
        if (params.toString()) {
            url += `?${params.toString()}`;
        }

        const response = await fetch(url, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.status === 401) {
            localStorage.removeItem('token');
            window.location.href = 'login.html';
            return;
        }

        let bookmarks = await response.json();
        bookmarksList = bookmarks; 
        
        const favOnly = document.getElementById('filterFavorite').checked;
        const archOnly = document.getElementById('filterArchived').checked;

        if (favOnly) bookmarks = bookmarks.filter(b => b.isFavorite);
        if (archOnly) bookmarks = bookmarks.filter(b => b.isArchived);

        const tableBody = document.getElementById('bookmarksTableBody');
        const emptyState = document.getElementById('emptyState');
        tableBody.innerHTML = '';

        if (bookmarks.length === 0) {
            emptyState.classList.remove('d-none');
        } else {
            emptyState.classList.add('d-none');
            bookmarks.forEach(bookmark => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><a href="single-bookmark.html?id=${bookmark.id}" class="text-decoration-none fw-bold">${bookmark.title}</a></td>
                    <td><a href="${bookmark.url}" target="_blank" class="text-truncate d-inline-block" style="max-width: 200px;">${bookmark.url}</a></td>
                    <td><span class="badge bg-secondary">${getCategoryName(bookmark.categoryId)}</span></td>
                    <td>
                        <span class="badge ${bookmark.isFavorite ? 'bg-warning text-dark' : 'bg-light text-muted border'}" style="cursor:pointer; font-size: 16px;" onclick="toggleFavorite(${bookmark.id})" title="Toggle Favorite">★</span>
                        <span class="badge ${bookmark.isArchived ? 'bg-dark' : 'bg-light text-muted border'}" style="cursor:pointer; font-size: 16px;" onclick="toggleArchived(${bookmark.id})" title="Toggle Archive">📦</span>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-warning" onclick="editBookmark(${bookmark.id})">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="deleteBookmark(${bookmark.id})">Delete</button>
                    </td>
                `;
                tableBody.appendChild(tr);
            });
        }
    } catch (error) {
        alert('Error loading bookmarks');
    }
}

document.getElementById('applyFilterBtn').addEventListener('click', fetchBookmarks);
document.getElementById('clearFilterBtn').addEventListener('click', () => {
    document.getElementById('filterSearch').value = '';
    document.getElementById('filterCategory').value = '';
    document.getElementById('filterFavorite').checked = false;
    document.getElementById('filterArchived').checked = false;
    fetchBookmarks();
});

const bookmarkForm = document.getElementById('bookmarkForm');
let myModal = null;
const modalElement = document.getElementById('bookmarkModal');
if (modalElement) {
    myModal = new bootstrap.Modal(modalElement);
}

document.querySelector('[data-bs-target="#bookmarkModal"]').addEventListener('click', function() {
    document.getElementById('bookmarkId').value = '';
    document.getElementById('modalTitle').textContent = 'Add Bookmark';
    bookmarkForm.reset();
});

window.editBookmark = function(id) {
    const bookmark = bookmarksList.find(b => b.id === id);
    if (bookmark) {
        document.getElementById('bookmarkId').value = bookmark.id;
        document.getElementById('bookmarkTitle').value = bookmark.title;
        document.getElementById('bookmarkUrl').value = bookmark.url;
        document.getElementById('bookmarkCategory').value = bookmark.categoryId;
        document.getElementById('modalTitle').textContent = 'Edit Bookmark';
        myModal.show();
    }
};

window.toggleFavorite = async function(id) {
    const bookmark = bookmarksList.find(b => b.id === id);
    if (!bookmark) return;
    bookmark.isFavorite = !bookmark.isFavorite;
    await updateBookmark(bookmark);
};

window.toggleArchived = async function(id) {
    const bookmark = bookmarksList.find(b => b.id === id);
    if (!bookmark) return;
    bookmark.isArchived = !bookmark.isArchived;
    await updateBookmark(bookmark);
};

async function updateBookmark(bookmarkData) {
    try {
        const response = await fetch(`http://linkvaultapi.runasp.net/api/bookmarks/${bookmarkData.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(bookmarkData)
        });
        if (response.ok) {
            fetchBookmarks();
        } else {
            alert('Error updating bookmark status');
        }
    } catch (error) {
        alert('Network error');
    }
}

bookmarkForm.addEventListener('submit', async function(event) {
    event.preventDefault();
    
    const id = document.getElementById('bookmarkId').value;
    const title = document.getElementById('bookmarkTitle').value;
    const urlValue = document.getElementById('bookmarkUrl').value;
    const categoryId = document.getElementById('bookmarkCategory').value;

    if (!categoryId) {
        alert("Please select a category first.");
        return;
    }

    const data = {
        title: title,
        url: urlValue,
        categoryId: parseInt(categoryId)
    };

    if (id) {
        data.id = parseInt(id);
        const existing = bookmarksList.find(b => b.id === data.id);
        if (existing) {
            data.isFavorite = existing.isFavorite;
            data.isArchived = existing.isArchived;
        }
    }

    let fetchUrl = 'http://linkvaultapi.runasp.net/api/bookmarks';
    let method = 'POST';

    if (id) {
        fetchUrl = `http://linkvaultapi.runasp.net/api/bookmarks/${id}`;
        method = 'PUT';
    }

    try {
        const response = await fetch(fetchUrl, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            bookmarkForm.reset();
            if (myModal) myModal.hide();
            const backdrops = document.querySelectorAll('.modal-backdrop');
            backdrops.forEach(b => b.remove());
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            
            fetchBookmarks();
        } else {
            const errorData = await response.json();
            alert(errorData.message || 'Error saving bookmark');
        }
    } catch (error) {
        alert('Network error');
    }
});

window.deleteBookmark = async function(id) {
    if (confirm('Are you sure you want to delete this bookmark?')) {
        try {
            const response = await fetch(`http://linkvaultapi.runasp.net/api/bookmarks/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok || response.status === 204) {
                fetchBookmarks();
            } else {
                alert('Error deleting bookmark');
            }
        } catch (error) {
            alert('Network error');
        }
    }
};

loadCategories().then(() => {
    fetchBookmarks();
});