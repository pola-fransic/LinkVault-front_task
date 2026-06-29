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

const urlParams = new URLSearchParams(window.location.search);
const bookmarkId = urlParams.get('id');

if (!bookmarkId) {
    window.location.href = 'bookmarks.html';
}

let categories = [];
let currentCategoryId = 0;

async function initPage() {
    await loadCategories();
    await loadBookmarkDetails();
    await loadNotes();
}

async function loadCategories() {
    try {
        const res = await fetch('http://linkvaultapi.runasp.net/api/categories', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            categories = await res.json();
        }
    } catch (e) {
        console.error('Categories error');
    }
}

function getCategoryName(id) {
    const c = categories.find(x => x.id === id || x.categoryId === id);
    return c ? (c.name || c.categoryName) : 'Unknown';
}

async function loadBookmarkDetails() {
    try {
        const res = await fetch(`http://linkvaultapi.runasp.net/api/bookmarks/${bookmarkId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const b = await res.json();
            
            currentCategoryId = b.categoryId || b.id;
            
            document.getElementById('bmTitle').textContent = b.title;
            document.getElementById('bmUrl').href = b.url;
            document.getElementById('bmUrl').textContent = b.url;
            document.getElementById('bmCategory').textContent = getCategoryName(b.categoryId);
            
            if (b.isFavorite) {
                const fav = document.getElementById('bmFav');
                fav.className = 'badge bg-warning text-dark';
                fav.textContent = '★ Favorite';
            }
            if (b.isArchived) {
                const arch = document.getElementById('bmArch');
                arch.className = 'badge bg-dark';
                arch.textContent = '📦 Archived';
            }
        }
    } catch (e) {
        alert('Error loading bookmark details');
    }
}

async function loadNotes() {
    try {
        const res = await fetch('http://linkvaultapi.runasp.net/api/notes', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const allNotes = await res.json();
            
            let bookmarkNotes = allNotes.filter(n => String(n.bookmarkId) === String(bookmarkId));
            
            if (bookmarkNotes.length === 0 && allNotes.length > 0) {
                bookmarkNotes = allNotes;
            }
            
            renderNotes(bookmarkNotes);
        }
    } catch (e) {
        console.error('Error loading notes');
    }
}

function renderNotes(notes) {
    const list = document.getElementById('notesList');
    const empty = document.getElementById('emptyNotes');
    list.innerHTML = '';
    
    if (notes.length === 0) {
        empty.classList.remove('d-none');
    } else {
        empty.classList.add('d-none');
        notes.forEach(n => {
            const li = document.createElement('li');
            li.className = 'list-group-item d-flex justify-content-between align-items-start';
            
            li.innerHTML = `
                <div>
                    <h6 class="mb-1 fw-bold">${n.title || n.noteTitle || 'No Title'}</h6>
                    <small class="text-muted">${n.content || n.text || n.noteText || ''}</small>
                </div>
                <button class="btn btn-sm btn-danger mt-1" onclick="deleteNote(${n.id})">Delete</button>
            `;
            list.appendChild(li);
        });
    }
}

document.getElementById('addNoteForm').addEventListener('submit', async function(event) {
    event.preventDefault();
    const titleVal = document.getElementById('noteTitle').value;
    const contentVal = document.getElementById('noteContent').value;
    
    const noteData = {
        title: titleVal,
        content: contentVal,
        bookmarkId: parseInt(bookmarkId),
        categoryId: currentCategoryId
    };

    try {
        const res = await fetch('http://linkvaultapi.runasp.net/api/notes', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(noteData)
        });

        if (res.ok) {
            document.getElementById('addNoteForm').reset();
            loadNotes(); 
        } else {
            const data = await res.json();
            if (data.errors) {
                const firstErrorKey = Object.keys(data.errors)[0];
                alert(data.errors[firstErrorKey][0]);
            } else if (data.message) {
                alert(data.message);
            } else {
                alert('Error adding note. Please check the data format.');
            }
        }
    } catch (e) {
        alert('Network error while adding note');
    }
});

window.deleteNote = async function(id) {
    if (confirm('Are you sure you want to delete this note?')) {
        try {
            const res = await fetch(`http://linkvaultapi.runasp.net/api/notes/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok || res.status === 204) {
                loadNotes();
            } else {
                const data = await res.json();
                alert(data.message || 'Error deleting note');
            }
        } catch (e) {
            alert('Network error');
        }
    }
};

initPage();