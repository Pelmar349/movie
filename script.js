// IMDb API Configuration
const API_KEY = '6e294849'; // http://www.omdbapi.com/apikey.aspx
const API_URL = 'https://www.omdbapi.com/';
const VIDEO_BASE_URL = 'https://www.playimdb.com/title/';

// DOM Elements
const heroTitle = document.getElementById('heroTitle');
const heroDescription = document.getElementById('heroDescription');
const hero = document.getElementById('hero');
const trendingPosters = document.getElementById('trendingPosters');
const topRatedPosters = document.getElementById('topRatedPosters');
const popularPosters = document.getElementById('popularPosters');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const searchResults = document.getElementById('search-results');
const searchPosters = document.getElementById('searchPosters');
const movieModal = document.getElementById('movieModal');
const modalBody = document.getElementById('modalBody');

// Video Player Modal
const videoModal = document.getElementById('videoModal') || createVideoModal();
let currentMovie = null;
let featuredMovies = [];
let currentHeroIndex = 0;
let heroSlideInterval = null;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    loadMovies();
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') handleSearch();
    });
    searchInput.addEventListener('input', handleSearchInput);
    searchInput.addEventListener('blur', () => {
        setTimeout(hideSuggestions, 150); // Delay to allow suggestion clicks
    });
    initializeRowSliders();
});

// CREATE VIDEO PLAYER MODAL (Add this HTML to your index.html body)
function createVideoModal() {
    const modal = document.createElement('div');
    modal.id = 'videoModal';
    modal.className = 'modal video-modal';
    modal.innerHTML = `
        <div class="video-modal-content">
            <span class="close-video" onclick="closeVideoModal()">&times;</span>
            <div class="video-container">
                <iframe id="videoFrame" src="" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
            </div>
            <div class="video-fallback">
                <p>If the embed is blocked, you can still open the movie page manually:</p>
                <p><a id="videoLink" href="#" target="_blank" rel="noopener">Open in new tab</a></p>
            </div>
            <div class="video-info">
                <h3 id="videoTitle"></h3>
                <p id="videoDescription"></p>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    return modal;
}

// Load initial movie data
async function loadMovies() {
    const trending = await fetchMovies('movie', 1);
    const featuredList = trending.slice(0, 6);
    featuredMovies = await Promise.all(featuredList.map(async movie => {
        if (!movie.imdbID) return null;
        const details = await fetchMovie(movie.imdbID);
        return details && !details.Error ? details : null;
    }));
    featuredMovies = featuredMovies.filter(Boolean);

    if (featuredMovies.length) {
        currentHeroIndex = 0;
        setHero(featuredMovies[currentHeroIndex]);
    } else {
        const heroMovie = await fetchMovie('tt0111161'); // Fallback movie
        setHero(heroMovie);
    }
    renderPosters(trending, trendingPosters);
    if (featuredMovies.length > 1 && typeof startHeroAutoSlide === 'function') {
        startHeroAutoSlide();
    }

    const topRated = await fetchMovies('movie', 2);
    renderPosters(topRated, topRatedPosters);

    const popular = await fetchMovies('movie', 3);
    renderPosters(popular, popularPosters);
}

// Fetch movies from IMDb API
async function fetchMovies(type = 'movie', page = 1, search = '') {
    try {
        const defaultTerms = ['star', 'love', 'war', 'dark', 'king'];
        const terms = search ? [search] : defaultTerms;

        for (const term of terms) {
            const typeParam = search ? '' : `&type=${type}`;
            const response = await fetch(`${API_URL}?apikey=${API_KEY}&s=${encodeURIComponent(term)}${typeParam}&page=${page}`);
            const data = await response.json();
            if (data.Response === 'True' && data.Search && data.Search.length) {
                return data.Search;
            }
        }

        return [];
    } catch (error) {
        console.error('Error fetching movies:', error);
        return [];
    }
}

// Fetch single movie details
async function fetchMovie(imdbID) {
    try {
        const response = await fetch(`${API_URL}?apikey=${API_KEY}&i=${imdbID}&plot=full`);
        return await response.json();
    } catch (error) {
        console.error('Error fetching movie:', error);
        return null;
    }
}

// Set hero section
function setHero(movie) {
    if (!movie || movie.Error) return;
    
    currentMovie = movie;
    heroTitle.textContent = movie.Title;
    heroDescription.textContent = movie.Plot || movie.Genre || movie.Year || 'Description not available.';
    
    if (movie.Poster && movie.Poster !== 'N/A') {
        hero.style.background = `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.7)), 
                                 url(${movie.Poster.replace('SX300', 'SX1920')}) center/cover`;
    }
}

function prevHeroMovie() {
    if (!featuredMovies.length) return;
    currentHeroIndex = (currentHeroIndex - 1 + featuredMovies.length) % featuredMovies.length;
    setHero(featuredMovies[currentHeroIndex]);
}

function nextHeroMovie() {
    if (!featuredMovies.length) return;
    currentHeroIndex = (currentHeroIndex + 1) % featuredMovies.length;
    setHero(featuredMovies[currentHeroIndex]);
}

function startHeroAutoSlide() {
    if (typeof heroSlideInterval !== 'undefined') {
        clearInterval(heroSlideInterval);
    }
    heroSlideInterval = setInterval(nextHeroMovie, 8000);
}

function stopHeroAutoSlide() {
    if (typeof heroSlideInterval !== 'undefined') {
        clearInterval(heroSlideInterval);
        heroSlideInterval = null;
    }
}

// Render posters
function renderPosters(movies, container) {
    container.innerHTML = '';
    movies.slice(0, 10).forEach(movie => { // Limit to 10 movies
        const poster = document.createElement('div');
        poster.className = 'poster';
        poster.innerHTML = `
            <img src="${movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/200x300/333/fff?text=No+Image'}" 
                 alt="${movie.Title}" 
                 onerror="this.src='https://via.placeholder.com/200x300/333/fff?text=No+Image'">
            <div class="poster-title">${movie.Title}</div>
        `;
        poster.onclick = () => showMovieInfo(movie);
        container.appendChild(poster);
    });
}

// 🎬 NEW: Play Video Function
function playVideo(imdbID, title = '') {
    const videoUrl = `${VIDEO_BASE_URL}${imdbID}/`;
    const frame = document.getElementById('videoFrame');
    const videoLink = document.getElementById('videoLink');
    const videoTitle = document.getElementById('videoTitle');
    const videoDescription = document.getElementById('videoDescription');

    frame.src = videoUrl;
    videoLink.href = videoUrl;
    videoTitle.textContent = title || 'Movie Player';
    videoDescription.textContent = 'This app embeds the movie page if allowed by the external site. Use the link if embedding is blocked.';

    document.getElementById('videoModal').style.display = 'block';
}

// Search functionality
async function handleSearch() {
    const query = searchInput.value.trim();
    if (!query) return;

    const results = await fetchMovies('movie', 1, query);
    renderPosters(results, searchPosters);
    searchResults.style.display = 'block';
    searchResults.scrollIntoView({ behavior: 'smooth' });
    hideSuggestions();
}

let searchTimeout;
async function handleSearchInput() {
    const query = searchInput.value.trim();
    clearTimeout(searchTimeout);

    if (query.length < 2) {
        hideSuggestions();
        return;
    }

    searchTimeout = setTimeout(async () => {
        const suggestions = await fetchSearchSuggestions(query);
        showSuggestions(suggestions);
    }, 300); // Debounce 300ms
}

async function fetchSearchSuggestions(query) {
    try {
        const response = await fetch(`${API_URL}?apikey=${API_KEY}&s=${encodeURIComponent(query)}`);
        const data = await response.json();
        return data.Search ? data.Search.slice(0, 5) : []; // Limit to 5 suggestions
    } catch (error) {
        console.error('Error fetching suggestions:', error);
        return [];
    }
}

function showSuggestions(suggestions) {
    const suggestionsDiv = document.getElementById('searchSuggestions');
    suggestionsDiv.innerHTML = '';

    if (suggestions.length === 0) {
        hideSuggestions();
        return;
    }

    suggestions.forEach(item => {
        const div = document.createElement('div');
        div.textContent = `${item.Title} (${item.Year})`;
        div.onclick = () => selectSuggestion(item.Title);
        suggestionsDiv.appendChild(div);
    });

    suggestionsDiv.style.display = 'block';
}

function hideSuggestions() {
    const suggestionsDiv = document.getElementById('searchSuggestions');
    suggestionsDiv.style.display = 'none';
}

function selectSuggestion(title) {
    searchInput.value = title;
    hideSuggestions();
    handleSearch();
}

function initializeRowSliders() {
    const buttons = document.querySelectorAll('.row-nav');
    buttons.forEach(button => {
        button.addEventListener('click', () => {
            const targetId = button.dataset.target;
            const row = document.getElementById(targetId);
            if (!row) return;
            const direction = button.classList.contains('row-nav-left') ? -1 : 1;
            row.scrollBy({ left: direction * 520, behavior: 'smooth' });
        });
    });
}

// Show movie info modal
async function showMovieInfo(movie) {
    const details = await fetchMovie(movie.imdbID);
    if (!details || details.Error) return;

    modalBody.innerHTML = `
        <img src="${details.Poster !== 'N/A' ? details.Poster : 'https://via.placeholder.com/300x450/333/fff?text=No+Image'}" 
             alt="${details.Title}" class="modal-poster">
        <div class="modal-info">
            <h2>${details.Title} (${details.Year})</h2>
            <p><strong>IMDb Rating:</strong> ${details.imdbRating}/10</p>
            <p><strong>Genre:</strong> ${details.Genre}</p>
            <p><strong>Director:</strong> ${details.Director}</p>
            <p><strong>Actors:</strong> ${details.Actors}</p>
            <p><strong>Runtime:</strong> ${details.Runtime}</p>
            <p>${details.Plot}</p>
            <button class="btn-play" onclick="playVideo('${details.imdbID}', '${details.Title}')">
                ▶ Play Movie
            </button>
        </div>
    `;
    movieModal.style.display = 'block';
}

// UPDATED: Hero Play Button
function playHeroVideo() {
    if (currentMovie && currentMovie.imdbID) {
        playVideo(currentMovie.imdbID, currentMovie.Title);
    }
}

function playTrailer() {
    playHeroVideo();
}

function showInfo() {
    if (currentMovie) {
        showMovieInfo(currentMovie);
    }
}

// Modal controls
function closeModal() {
    movieModal.style.display = 'none';
}

function closeVideoModal() {
    const frame = document.getElementById('videoFrame');
    if (frame) {
        frame.src = 'about:blank';
    }
    const videoModalElement = document.getElementById('videoModal');
    if (videoModalElement) {
        videoModalElement.style.display = 'none';
    }
}

// Close modals on outside click
window.onclick = function(event) {
    const videoModal = document.getElementById('videoModal');
    if (event.target === movieModal) {
        closeModal();
    } else if (event.target === videoModal) {
        closeVideoModal();
    }
}