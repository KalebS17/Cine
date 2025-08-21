const API_KEY = "7fef113a"; // 🔑 tu API Key de OMDb

const API_URL = "http://localhost:3000/api/reservas";

// Obtener parámetros de la URL (película)
const urlParams = new URLSearchParams(window.location.search);
const movieTitle = urlParams.get("title") || "Batman";

// Mostrar información de la película en la cabecera
async function mostrarInfoPelicula() {
    try {
        const res = await fetch(`https://www.omdbapi.com/?t=${encodeURIComponent(movieTitle)}&apikey=${API_KEY}`);
        const data = await res.json();
        if (data.Response === "True") {
            document.getElementById("movie-title").textContent = `${data.Title} (${data.Year})`;
            document.getElementById("movie-info").textContent = `${data.Genre || ""} | ${data.Runtime || ""} | ${data.Rated || ""}`;
            document.getElementById("movie-plot").textContent = data.Plot || "";
            // Cambia el póster si existe
            if (data.Poster && data.Poster !== "N/A") {
                document.querySelector("header img").src = data.Poster;
            }
        } else {
            document.getElementById("movie-title").textContent = movieTitle;
            document.getElementById("movie-info").textContent = "";
            document.getElementById("movie-plot").textContent = "No se encontró información de la película.";
        }
    } catch (err) {
        document.getElementById("movie-title").textContent = movieTitle;
        document.getElementById("movie-info").textContent = "";
        document.getElementById("movie-plot").textContent = "Error al cargar información de la película.";
    }
}

// Llama a la función al cargar la página
mostrarInfoPelicula();

// Elementos del DOM
const seatMapContainer = document.getElementById("seat-map");
const dateButtons = document.querySelectorAll('#date-selector button');
const timeButtons = document.querySelectorAll('#time-selector button');

const rows = ['K','J','I','H','G','F','E','D','C','B','A'];
const seatsPerRow = 20;

// --- Selección de fecha y hora ---
let selectedDateIndex = 0;
let selectedTimeIndex = 1;
let selectedDate = dateButtons[selectedDateIndex].textContent;
let selectedTime = timeButtons[selectedTimeIndex].textContent;

// --- Pestaña flotante ---
function getSelectedSeats() {
    return Array.from(document.querySelectorAll(".seat.selected")).map(seat => seat.dataset.id);
}

function updateSelectionPanel() {
    let panel = document.getElementById('selection-panel');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'selection-panel';
        panel.className = 'fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-gray-900 bg-opacity-90 px-6 py-3 rounded-full shadow-lg flex gap-6 items-center text-base z-50';
        document.body.appendChild(panel);
    }
    const seats = getSelectedSeats();
    panel.innerHTML = `
        <span>Fecha: <b>${selectedDate}</b></span>
        <span>Horario: <b>${selectedTime}</b></span>
        <span>Asientos: <b>${seats.length > 0 ? seats.join(', ') : 'Ninguno'}</b></span>
    `;
}

// --- Obtener fecha ISO según botón seleccionado ---
function getFechaISO() {
    const hoy = new Date();
    hoy.setHours(0,0,0,0);
    if (selectedDateIndex === 0) {
        return hoy.toISOString().slice(0,10);
    } else if (selectedDateIndex === 1) {
        const manana = new Date(hoy);
        manana.setDate(hoy.getDate() + 1);
        return manana.toISOString().slice(0,10);
    } else if (selectedDateIndex === 2) {
        const pasado = new Date(hoy);
        pasado.setDate(hoy.getDate() + 2);
        return pasado.toISOString().slice(0,10);
    }
    return hoy.toISOString().slice(0,10);
}

// --- Obtener reservas del backend ---
async function getReservas() {
    const fechaISO = getFechaISO();
    const res = await fetch(`${API_URL}?pelicula=${encodeURIComponent(movieTitle)}&fecha=${fechaISO}&horario=${encodeURIComponent(selectedTime)}`);
    return await res.json();
}

// --- Renderizar asientos ---
async function renderSeats() {
    seatMapContainer.innerHTML = ""; // Limpia el mapa antes de renderizar

    const reservas = await getReservas();
    const ocupados = reservas.map(r => r.asiento);

    rows.forEach(row => {
        const rowDiv = document.createElement("div");
        rowDiv.className = "flex items-center justify-center gap-2";

        const rowLabel = document.createElement("div");
        rowLabel.className = "w-6 text-center font-semibold text-gray-400";
        rowLabel.textContent = row;
        rowDiv.appendChild(rowLabel);

        const seatContainer = document.createElement("div");
        seatContainer.className = "flex gap-1.5";

        for (let i = 1; i <= seatsPerRow; i++) {
            const seat = document.createElement("div");
            seat.className = "seat";
            const seatId = `${row}-${i}`;
            seat.dataset.id = seatId;

            if (ocupados.includes(seatId)) {
                seat.classList.add("occupied");
            } else {
                seat.addEventListener("click", () => {
                    seat.classList.toggle("selected");
                    updateSelectionPanel();
                });
            }

            if (i === 10) seat.style.marginRight = "20px"; // pasillo
            seatContainer.appendChild(seat);
        }

        rowDiv.appendChild(seatContainer);
        seatMapContainer.appendChild(rowDiv);
    });
}

// --- Eventos de selección ---
dateButtons.forEach((btn, idx) => {
    btn.addEventListener('click', async (e) => {
        e.preventDefault();
        dateButtons.forEach(b => b.classList.remove('bg-indigo-600'));
        btn.classList.add('bg-indigo-600');
        selectedDate = btn.textContent;
        selectedDateIndex = idx;
        updateSelectionPanel();
        await renderSeats();
    });
});
timeButtons.forEach((btn, idx) => {
    btn.addEventListener('click', async (e) => {
        e.preventDefault();
        timeButtons.forEach(b => b.classList.remove('bg-indigo-600'));
        btn.classList.add('bg-indigo-600');
        selectedTime = btn.textContent;
        selectedTimeIndex = idx;
        updateSelectionPanel();
        await renderSeats();
    });
});

// --- Actualiza la pestaña al seleccionar asientos ---
seatMapContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('seat') && !e.target.classList.contains('occupied')) {
        setTimeout(updateSelectionPanel, 0);
    }
});

// --- Reservar asientos ---
async function reservarAsientos() {
    const asientos = getSelectedSeats();
    if (asientos.length === 0) {
        alert("Selecciona al menos un asiento.");
        return;
    }
    const fechaISO = getFechaISO();

    for (let asiento of asientos) {
        try {
            const res = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    pelicula: movieTitle,
                    fecha: fechaISO,
                    horario: selectedTime,
                    asiento
                })
            });

            const data = await res.json();
            if (!res.ok) {
                alert(`Error con asiento ${asiento}: ${data.error}`);
            }
        } catch (err) {
            console.error("Error en la reserva:", err);
        }
    }

    alert("Reserva realizada ✅");
    await renderSeats();
    updateSelectionPanel();
}

// --- Botón de confirmar ---
const confirmarBtn = Array.from(document.querySelectorAll("button"))
    .find(btn => btn.textContent.includes("Confirmar Selección"));
if (confirmarBtn) {
    confirmarBtn.addEventListener("click", function(e) {
        e.preventDefault();
        reservarAsientos();
    });
}

// --- Inicialización ---
updateSelectionPanel();
renderSeats();