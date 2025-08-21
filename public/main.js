const API_KEY = "7fef113a";
const moviesContainer = document.getElementById("movies-container");
const loading = document.getElementById("loading");

// Lista de títulos a buscar en la API
const movieQueries = ["Avengers", "Spider-Man", "Batman", "Fast and Furious", "Jurassic Park", "Star Wars"];

// Función para obtener películas por título
async function fetchMovies(title) {
    try {
        const res = await fetch(`https://www.omdbapi.com/?t=${encodeURIComponent(title)}&apikey=${API_KEY}`);
        const data = await res.json();
        if (data.Response === "True") {
            renderMovie(data);
        } else {
            console.warn("No encontrado:", title);
        }
    } catch (err) {
        console.error("Error al cargar películas:", err);
    }
}

// Renderizar card de película
function renderMovie(movie) {
    const card = document.createElement("div");
    card.className = "bg-gray-900 rounded-lg overflow-hidden shadow-lg transform hover:scale-105 transition-transform duration-300";

    card.innerHTML = `
    <div class="relative">
    <img 
        src="${movie.Poster !== "N/A" ? movie.Poster : "assets/images/no-poster.png"}" 
        alt="${movie.Title}" 
        class="w-full h-auto"
    />
    <div class="absolute bottom-0 left-0 w-full p-4 movie-poster-overlay">
        <h3 class="text-white font-bold text-lg">${movie.Title} (${movie.Year})</h3>
        <p class="text-sm text-gray-300">${movie.Genre || "Género desconocido"}</p>
    </div>
    </div>
    <button 
    class="w-full bg-green-600 text-white py-3 font-semibold flex items-center justify-center hover:bg-green-700 transition-colors"
    onclick="window.location.href='movie.html?title=${encodeURIComponent(movie.Title)}'">
    <span class="material-icons mr-2">theaters</span> RESERVAR
    </button>
`;

    moviesContainer.appendChild(card);
}

// Inicializar cartelera
async function init() {
    for (let title of movieQueries) {
        await fetchMovies(title);
    }
    loading.style.display = "none";
}

init();
