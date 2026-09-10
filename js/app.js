
// State and Data
let data = {};
const PASS = "2026china";

// DOM Elements
const loginScreen = document.getElementById('login-screen');
const appScreen = document.getElementById('app-screen');
const loginForm = document.getElementById('login-form');
const pwdInput = document.getElementById('password');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');
const navItems = document.querySelectorAll('.nav-item');
const tabContents = document.querySelectorAll('.tab-content');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupNavigation();
});

function checkAuth() {
    if (sessionStorage.getItem('auth') === 'true') {
        showApp();
    }
}

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (pwdInput.value === PASS) {
        sessionStorage.setItem('auth', 'true');
        loginError.classList.add('hidden');
        showApp();
    } else {
        loginError.classList.remove('hidden');
    }
});

logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem('auth');
    appScreen.classList.add('hidden');
    loginScreen.classList.remove('hidden');
    pwdInput.value = '';
});

function showApp() {
    loginScreen.classList.add('hidden');
    appScreen.classList.remove('hidden');
    loadData();
}

// Navigation Logic
function setupNavigation() {
    navItems.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update buttons
            navItems.forEach(nav => nav.classList.remove('active'));
            btn.classList.add('active');
            
            // Update sections
            const targetId = btn.getAttribute('data-target');
            tabContents.forEach(sec => sec.classList.add('hidden'));
            document.getElementById(targetId).classList.remove('hidden');
            window.scrollTo(0,0);
        });
    });
}

// Load Data
async function loadData() {
    try {
        // Fetch files locally via relative paths (Works on GitHub Pages)
        const [itRes, hoRes, trRes, deRes, chRes] = await Promise.all([
            fetch('./data/itinerary.json'),
            fetch('./data/hotels.json'),
            fetch('./data/transport.json'),
            fetch('./data/destinations.json'),
            fetch('./data/checklist.json')
        ]);
        
        data.itinerario = await itRes.json();
        data.hoteles = await hoRes.json();
        data.transporte = await trRes.json();
        data.destinos = await deRes.json();
        data.checklist = await chRes.json();

        renderApp();
    } catch (e) {
        console.error("Error loading JSON. If running locally via file:// use a local server or GitHub Pages.", e);
        // Fallback message for user
        document.getElementById('itinerary-list').innerHTML = '<p>Error cargando datos. Asegúrate de servir la app en un servidor web o GitHub Pages (CORS policy).</p>';
    }
}

function renderApp() {
    renderSummary();
    renderItinerary();
    renderHotels();
    renderTransports();
    renderMoreInfo();
}

function formatDateDisplay(dateStr) {
    if(!dateStr) return "";
    const parts = dateStr.split('-');
    if(parts.length !== 3) return dateStr;
    const date = new Date(parts[0], parts[1]-1, parts[2]);
    const day = date.getDate();
    const month = date.toLocaleString('es-ES', { month: 'short' }).toUpperCase();
    return `${day} ${month}`;
}

// 1. Render Summary
function renderSummary() {
    const container = document.getElementById('summary-timeline');
    container.innerHTML = '';
    
    // Group by destination to create timeline
    let currentDest = null;
    let startDate = null;
    let endDate = null;
    
    const groups = [];
    data.itinerario.forEach(it => {
        if (it.destino !== currentDest) {
            if (currentDest !== null) {
                groups.push({ dest: currentDest, start: startDate, end: endDate });
            }
            currentDest = it.destino;
            startDate = it.fecha;
            endDate = it.fecha;
        } else {
            endDate = it.fecha;
        }
    });
    if (currentDest) {
        groups.push({ dest: currentDest, start: startDate, end: endDate });
    }
    
    groups.forEach(g => {
        let dateLabel = formatDateDisplay(g.start);
        if (g.start !== g.end) {
            dateLabel = `${formatDateDisplay(g.start).split(' ')[0]}–${formatDateDisplay(g.end)}`;
        }
        container.innerHTML += `
            <div class="summary-item">
                <div class="summary-date">${dateLabel}</div>
                <div class="summary-dest">${g.dest}</div>
            </div>
        `;
    });
}

// 2. Render Itinerary
function renderItinerary() {
    const container = document.getElementById('itinerary-list');
    container.innerHTML = '';
    
    data.itinerario.forEach((it, index) => {
        const accordion = document.createElement('div');
        accordion.className = 'accordion';
        
        let headerHTML = `
            <button class="accordion-header" aria-expanded="false">
                <div>
                    <div class="accordion-title">${formatDateDisplay(it.fecha)} · ${it.destino.toUpperCase()}</div>
                    <div class="accordion-subtitle">${it.dia_semana}</div>
                </div>
                <span class="accordion-icon">＋</span>
            </button>
        `;
        
        let bodyHTML = `<div class="accordion-body">`;
        
        if (it.manana) {
            bodyHTML += `<div class="day-part"><h4>☀ MAÑANA</h4><p>${it.manana.replace(/\n/g, '<br>')}</p></div>`;
        }
        if (it.tarde) {
            bodyHTML += `<div class="day-part"><h4>☀ TARDE</h4><p>${it.tarde.replace(/\n/g, '<br>')}</p></div>`;
        }
        if (it.noche) {
            bodyHTML += `<div class="day-part"><h4>🌙 NOCHE</h4><p>${it.noche.replace(/\n/g, '<br>')}</p></div>`;
        }
        
        let notesHTML = "";
        if (it.traslados && it.traslados !== "nan") notesHTML += `Traslados: ${it.traslados}<br>`;
        if (it.notas && it.notas !== "nan") notesHTML += `${it.notas.replace(/\n/g, '<br>')}`;
        
        if (notesHTML.trim().length > 0 && notesHTML !== "nan") {
            bodyHTML += `<div class="day-notes"><strong>PARA RECORDAR</strong>${notesHTML}</div>`;
        }
        
        bodyHTML += `</div>`;
        accordion.innerHTML = headerHTML + bodyHTML;
        
        // Add single-open behavior
        const btn = accordion.querySelector('.accordion-header');
        btn.addEventListener('click', () => {
            const isOpen = accordion.classList.contains('open');
            // Close all
            document.querySelectorAll('#itinerary-list .accordion').forEach(acc => {
                acc.classList.remove('open');
                acc.querySelector('.accordion-header').setAttribute('aria-expanded', 'false');
            });
            // Open this if it wasn't open
            if (!isOpen) {
                accordion.classList.add('open');
                btn.setAttribute('aria-expanded', 'true');
            }
        });
        
        container.appendChild(accordion);
    });
}

// 3. Render Hotels
function renderHotels() {
    const container = document.getElementById('hotels-list');
    container.innerHTML = '';
    
    data.hoteles.forEach(h => {
        let photo = "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80"; // Placeholder
        let mapsUrl = h.direccion ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.direccion)}` : "#";
        
        let card = `
            <div class="card">
                <img src="${photo}" alt="Hotel ${h.hotel}" class="card-img">
                <div class="card-content">
                    <div class="card-city">${h.ciudad}</div>
                    <h4 class="card-title">${h.hotel}</h4>
                    <div class="card-dates">🗓️ ${formatDateDisplay(h.check_in)} → ${formatDateDisplay(h.check_out)}</div>
                    <p class="card-address">📍 ${h.direccion}</p>
                    <div class="card-actions">
                        ${h.enlace ? `<a href="${h.enlace}" target="_blank" class="btn-outline">Ver hotel</a>` : ''}
                        <a href="${mapsUrl}" target="_blank" class="btn-outline">Cómo llegar</a>
                    </div>
                </div>
            </div>
        `;
        container.innerHTML += card;
    });
}

// 4. Render Transports
function renderTransports() {
    const container = document.getElementById('transport-list');
    container.innerHTML = '';
    
    data.transporte.forEach(t => {
        let icon = "🚗";
        if (t.tipo.toLowerCase().includes('vuelo')) icon = "✈️";
        if (t.tipo.toLowerCase().includes('tren')) icon = "🚄";
        if (t.tipo.toLowerCase().includes('barco') || t.tipo.toLowerCase().includes('ferry')) icon = "⛴️";
        
        container.innerHTML += `
            <div class="transport-card">
                <div class="transport-icon">${icon}</div>
                <div class="transport-details">
                    <div class="transport-date">${formatDateDisplay(t.fecha)}</div>
                    <div class="transport-route">${t.trayecto}</div>
                    <div class="transport-times">${t.salida} ${t.llegada ? '→ ' + t.llegada : ''}</div>
                    ${t.operador ? `<div class="transport-times">${t.operador}</div>` : ''}
                </div>
            </div>
        `;
    });
}

// 5. Render More Info
function renderMoreInfo() {
    // Checklist
    const chkContainer = document.getElementById('checklist-list');
    chkContainer.innerHTML = '';
    data.checklist.forEach(c => {
        chkContainer.innerHTML += `
            <div class="checklist-item">
                <div class="checklist-box"></div>
                <div class="checklist-text">
                    ${c.tarea}
                    <small>${c.cuando} ${c.notas ? '· ' + c.notas : ''}</small>
                </div>
            </div>
        `;
    });
    
    // Destinations
    const destContainer = document.getElementById('destinations-list');
    destContainer.innerHTML = '';
    data.destinos.forEach(d => {
        const accordion = document.createElement('div');
        accordion.className = 'accordion';
        
        let headerHTML = `
            <button class="accordion-header" aria-expanded="false">
                <div class="accordion-title">${d.nombre.toUpperCase()}</div>
                <span class="accordion-icon">＋</span>
            </button>
        `;
        
        let bodyHTML = `
            <div class="accordion-body">
                <div class="dest-section">
                    <h4>Sobre la ciudad</h4>
                    <p>${d.sobre_la_ciudad}</p>
                </div>
                <div class="dest-section">
                    <h4>Qué ver</h4>
                    <ul>${d.que_ver.map(i => `<li>${i}</li>`).join('')}</ul>
                </div>
                <div class="dest-section">
                    <h4>Gastronomía</h4>
                    <ul>${d.gastronomia.map(i => `<li>${i}</li>`).join('')}</ul>
                </div>
                <div class="dest-section">
                    <h4>Curiosidades</h4>
                    <ul>${d.curiosidades.map(i => `<li>${i}</li>`).join('')}</ul>
                </div>
                <div class="dest-section">
                    <h4>Consejos</h4>
                    <ul>${d.consejos.map(i => `<li>${i}</li>`).join('')}</ul>
                </div>
            </div>
        `;
        
        accordion.innerHTML = headerHTML + bodyHTML;
        
        const btn = accordion.querySelector('.accordion-header');
        btn.addEventListener('click', () => {
            const isOpen = accordion.classList.contains('open');
            // Close all
            document.querySelectorAll('#destinations-list .accordion').forEach(acc => {
                acc.classList.remove('open');
                acc.querySelector('.accordion-header').setAttribute('aria-expanded', 'false');
            });
            if (!isOpen) {
                accordion.classList.add('open');
                btn.setAttribute('aria-expanded', 'true');
            }
        });
        
        destContainer.appendChild(accordion);
    });
}
