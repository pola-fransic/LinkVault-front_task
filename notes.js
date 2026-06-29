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
let notesList = [];

async function loadCategories() {
    try {
        const response = await fetch('http://linkvaultapi.runasp.net/api/categories', {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            categoriesList = await response.json();
            const filterSelect = document.getElementById('filterCategory');
            const formSelect = document.getElementById('formNoteCategory');
            
            filterSelect.innerHTML = '<option value="">All Categories</option>';
            formSelect.innerHTML = '';
            
            if (categoriesList.length === 0) {
                formSelect.innerHTML = '<option value="" disabled selected>No categories found!</option>';
            } else {
                categoriesList.forEach(cat => {
                    const catName = cat.name || cat.categoryName;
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

async function fetchNotes() {
    try {
        const response = await fetch('http://linkvaultapi.runasp.net/api/notes', {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.status === 401) {
            localStorage.removeItem('token');
            window.location.href = 'login.html';
            return;
        }

        let notes = await response.json();
        notesList = notes;
        
        const categoryFilter = document.getElementById('filterCategory').value;
        if (categoryFilter) {
            notes = notes.filter(n => String(n.categoryId) === String(categoryFilter));
        }

        const tableBody = document.getElementById('notesTableBody');
        const emptyState = document.getElementById('emptyState');
        tableBody.innerHTML = '';

        if (notes.length === 0) {
            emptyState.classList.remove('d-none');
        } else {
            emptyState.classList.add('d-none');
            notes.forEach(note => {
                const tr = document.createElement('tr');
                const noteTitle = note.title || note.noteTitle || 'No Title';
                const noteContent = note.content || note.text || note.noteText || '';
                const isPinned = note.isPinned || false;
                
                tr.innerHTML = `
                    <td class="fw-bold">${noteTitle}</td>
                    <td class="text-truncate" style="max-width: 200px;">${noteContent}</td>
                    <td><span class="badge bg-secondary">${getCategoryName(note.categoryId)}</span></td>
                    <td>
                        <span class="badge ${isPinned ? 'bg-success' : 'bg-light text-muted border'}" style="cursor:pointer; font-size: 14px;" onclick="togglePin(${note.id})" title="Toggle Pin">📌</span>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-warning" onclick="editNote(${note.id})">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="deleteNote(${note.id})">Delete</button>
                    </td>
                `;
                tableBody.appendChild(tr);
            });
        }
    } catch (error) {
        alert('Error loading notes');
    }
}

document.getElementById('applyFilterBtn').addEventListener('click', fetchNotes);
document.getElementById('clearFilterBtn').addEventListener('click', () => {
    document.getElementById('filterCategory').value = '';
    fetchNotes();
});

const noteForm = document.getElementById('noteForm');
let myModal = null;
const modalElement = document.getElementById('noteModal');
if (modalElement) {
    myModal = new bootstrap.Modal(modalElement);
}

document.querySelector('[data-bs-target="#noteModal"]').addEventListener('click', function() {
    document.getElementById('noteId').value = '';
    document.getElementById('modalTitle').textContent = 'Add Note';
    noteForm.reset();
});

window.editNote = function(id) {
    const note = notesList.find(n => n.id === id);
    if (note) {
        document.getElementById('noteId').value = note.id;
        document.getElementById('formNoteTitle').value = note.title || note.noteTitle || '';
        document.getElementById('formNoteContent').value = note.content || note.text || note.noteText || '';
        document.getElementById('formNoteCategory').value = note.categoryId;
        document.getElementById('modalTitle').textContent = 'Edit Note';
        myModal.show();
    }
};

window.togglePin = async function(id) {
    const note = notesList.find(n => n.id === id);
    if (!note) return;
    note.isPinned = !note.isPinned;
    await updateNote(note);
};

async function updateNote(noteData) {
    try {
        const response = await fetch(`http://linkvaultapi.runasp.net/api/notes/${noteData.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(noteData)
        });
        if (response.ok) {
            fetchNotes();
        } else {
            alert('Error updating note status');
        }
    } catch (error) {
        alert('Network error');
    }
}

noteForm.addEventListener('submit', async function(event) {
    event.preventDefault();
    
    const id = document.getElementById('noteId').value;
    const titleVal = document.getElementById('formNoteTitle').value;
    const contentVal = document.getElementById('formNoteContent').value;
    const categoryIdVal = document.getElementById('formNoteCategory').value;

    if (!categoryIdVal) {
        alert("Please select a category first.");
        return;
    }

    const data = {
        title: titleVal,
        content: contentVal,
        categoryId: parseInt(categoryIdVal)
    };

    if (id) {
        data.id = parseInt(id);
        const existing = notesList.find(n => n.id === data.id);
        if (existing) {
            data.isPinned = existing.isPinned;
            data.bookmarkId = existing.bookmarkId; 
        }
    }

    let fetchUrl = 'http://linkvaultapi.runasp.net/api/notes';
    let method = 'POST';

    if (id) {
        fetchUrl = `http://linkvaultapi.runasp.net/api/notes/${id}`;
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
            noteForm.reset();
            if (myModal) myModal.hide();
            const backdrops = document.querySelectorAll('.modal-backdrop');
            backdrops.forEach(b => b.remove());
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            
            fetchNotes();
        } else {
            const errorData = await response.json();
            if (errorData.errors) {
                const firstErrorKey = Object.keys(errorData.errors)[0];
                alert(errorData.errors[firstErrorKey][0]);
            } else if (errorData.message) {
                alert(errorData.message);
            } else {
                alert('Error saving note.');
            }
        }
    } catch (error) {
        alert('Network error');
    }
});

window.deleteNote = async function(id) {
    if (confirm('Are you sure you want to delete this note?')) {
        try {
            const response = await fetch(`http://linkvaultapi.runasp.net/api/notes/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok || response.status === 204) {
                fetchNotes();
            } else {
                alert('Error deleting note');
            }
        } catch (error) {
            alert('Network error');
        }
    }
};

loadCategories().then(() => {
    fetchNotes();
});