const style = document.createElement('style');
style.innerHTML = `
    body.dark-mode { background-color: #121212 !important; color: #ffffff !important; }
    body.dark-mode .navbar { background-color: #000000 !important; }
    body.dark-mode .card, body.dark-mode .modal-content { background-color: #1e1e1e !important; color: #ffffff !important; border-color: #333; }
    
    body.dark-mode .table { color: #ffffff !important; border-color: #444 !important; }
    body.dark-mode .table th, body.dark-mode .table td, body.dark-mode .table thead th { 
        background-color: #1e1e1e !important; 
        color: #ffffff !important; 
        border-color: #444 !important; 
    }
    body.dark-mode .table-hover tbody tr:hover th, body.dark-mode .table-hover tbody tr:hover td { 
        background-color: #2c2c2c !important; 
    }
    
    body.dark-mode input, body.dark-mode select, body.dark-mode textarea { background-color: #2c2c2c !important; color: #fff !important; border-color: #444 !important; }
    body.dark-mode .modal-header, body.dark-mode .modal-footer { border-color: #333; }
    body.dark-mode .btn-close { filter: invert(1); }
    
    /* التعديل الجديد: تفتيح لون الرسائل الرمادية في الدارك مود */
    body.dark-mode .text-muted, 
    body.dark-mode #emptyState, 
    body.dark-mode #emptyNotes { 
        color: #adb5bd !important; 
    }
    
    #globalSpinner { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 9999; display: flex; justify-content: center; align-items: center; }
    .toast-container { z-index: 10000; }
`;
document.head.appendChild(style);

document.body.insertAdjacentHTML('beforeend', `
    <div id="globalSpinner" class="d-none">
        <div class="spinner-border text-light" style="width: 4rem; height: 4rem;" role="status">
            <span class="visually-hidden">Loading...</span>
        </div>
    </div>
    <div class="toast-container position-fixed bottom-0 end-0 p-3" id="toastContainer"></div>
`);

function initDarkMode() {
    const isDark = localStorage.getItem('darkMode') === 'true';
    if (isDark) document.body.classList.add('dark-mode');
    
    const navRight = document.querySelector('.navbar .d-flex');
    if (navRight) {
        const btn = document.createElement('button');
        btn.className = 'btn btn-outline-light btn-sm me-3';
        btn.innerHTML = isDark ? '☀️ Light' : '🌙 Dark';
        
        btn.onclick = () => {
            document.body.classList.toggle('dark-mode');
            const darkNow = document.body.classList.contains('dark-mode');
            localStorage.setItem('darkMode', darkNow);
            btn.innerHTML = darkNow ? '☀️ Light' : '🌙 Dark';
        };
        navRight.prepend(btn);
    }
}

window.showToast = function(message, type = 'success') {
    const bg = type === 'success' ? 'bg-success' : 'bg-danger';
    const toastHtml = `
        <div class="toast align-items-center text-white ${bg} border-0" role="alert" aria-live="assertive" aria-atomic="true">
            <div class="d-flex">
                <div class="toast-body fw-bold">${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>
        </div>
    `;
    const container = document.getElementById('toastContainer');
    container.insertAdjacentHTML('beforeend', toastHtml);
    const toastEl = container.lastElementChild;
    const toast = new bootstrap.Toast(toastEl, { delay: 3000 });
    toast.show();
    toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
};

window.showSpinner = function() { 
    document.getElementById('globalSpinner').classList.remove('d-none'); 
};
window.hideSpinner = function() { 
    document.getElementById('globalSpinner').classList.add('d-none'); 
};

initDarkMode();