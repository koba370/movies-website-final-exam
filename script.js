const API_KEY = '236e6e8e';
const API_URL = 'https://www.omdbapi.com/';

let currentPage = 1;
let totalResults = 0;
let currentQuery = '';
let currentCategory = '';

const WATCHLIST_KEY = 'moviehub_watchlist';
const WATCHED_KEY = 'moviehub_watched';
const RECENT_KEY = 'moviehub_recent';

const trendingMovieIds = [
    'tt0111161',
    'tt0068646',
    'tt0468569',
    'tt0108052',
    'tt0167260',
    'tt0110912',
    'tt0120737',
    'tt0109830',
    'tt1375666',
    'tt0137523',
    'tt0167261',
    'tt0080684',
];

const categorySearchTerms = {
    'action': 'action',
    'comedy': 'comedy',
    'drama': 'drama',
    'horror': 'horror',
    'sci-fi': 'science fiction',
    'thriller': 'thriller',
    'romance': 'love',
    'animation': 'animation'
};

const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const trendingMoviesContainer = document.getElementById('trendingMovies');
const searchResultsSection = document.getElementById('searchResultsSection');
const searchResultsContainer = document.getElementById('searchResults');
const sectionTitle = document.getElementById('sectionTitle');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const pageNumbers = document.getElementById('pageNumbers');
const movieModal = document.getElementById('movieModal');
const modalBody = document.getElementById('modalBody');
const modalClose = document.querySelector('.modal-close');
const modalOverlay = document.querySelector('.modal-overlay');

const watchlistToggle = document.getElementById('watchlistToggle');
const watchlistCount = document.getElementById('watchlistCount');
const watchlistSection = document.getElementById('watchlistSection');
const recentlyViewedSection = document.getElementById('recentlyViewedSection');
const burgerMenu = document.getElementById('burgerMenu');
const nav = document.querySelector('.nav');
const header = document.querySelector('.header');
const dropdownToggle = document.getElementById('dropdownToggle');

searchBtn.addEventListener('click', handleSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch();
});

prevBtn.addEventListener('click', () => {
    if (currentPage > 1) {
        currentPage--;
        if (currentQuery) {
            searchMovies(currentQuery, currentPage);
        }
    }
});

nextBtn.addEventListener('click', () => {
    if (currentPage < Math.ceil(totalResults / 10)) {
        currentPage++;
        if (currentQuery) {
            searchMovies(currentQuery, currentPage);
        }
    }
});

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', closeModal);


watchlistToggle.addEventListener('click', toggleWatchlistView);

if (burgerMenu) {
    burgerMenu.addEventListener('click', () => {
        burgerMenu.classList.toggle('active');
        nav.classList.toggle('active');
        document.body.style.overflow = nav.classList.contains('active') ? 'hidden' : 'auto';
    });
}

function closeMobileMenu() {
    if (burgerMenu) {
        burgerMenu.classList.remove('active');
        nav.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

if (dropdownToggle) {
    dropdownToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelector('.dropdown').classList.toggle('active');
    });
}

document.querySelectorAll('[data-category]').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const category = e.target.dataset.category;
        currentCategory = category;
        currentQuery = categorySearchTerms[category];
        currentPage = 1;
        sectionTitle.textContent = `${category.charAt(0).toUpperCase() + category.slice(1)} Movies`;
        searchMovies(currentQuery, currentPage);
        
        closeMobileMenu();
    });
});

let lastScroll = 0;
window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    
    if (currentScroll > 100) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
    
    lastScroll = currentScroll;
});

function getWatchlist() {
    return JSON.parse(localStorage.getItem(WATCHLIST_KEY) || '[]');
}

function saveWatchlist(watchlist) {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    updateWatchlistCount();
}

function getWatched() {
    return JSON.parse(localStorage.getItem(WATCHED_KEY) || '[]');
}

function saveWatched(watched) {
    localStorage.setItem(WATCHED_KEY, JSON.stringify(watched));
}

function getRecentlyViewed() {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
}

function saveRecentlyViewed(recent) {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
}

function addToWatchlist(movie) {
    const watchlist = getWatchlist();
    const exists = watchlist.find(m => m.imdbID === movie.imdbID);
    if (!exists) {
        watchlist.unshift(movie);
        saveWatchlist(watchlist);
    }
}

function removeFromWatchlist(imdbID) {
    let watchlist = getWatchlist();
    watchlist = watchlist.filter(m => m.imdbID !== imdbID);
    saveWatchlist(watchlist);
}

function toggleWatched(imdbID) {
    const watched = getWatched();
    const index = watched.indexOf(imdbID);
    if (index > -1) {
        watched.splice(index, 1);
    } else {
        watched.push(imdbID);
    }
    saveWatched(watched);
}

function addToRecentlyViewed(movie) {
    let recent = getRecentlyViewed();
    recent = recent.filter(m => m.imdbID !== movie.imdbID);
    recent.unshift(movie);
    recent = recent.slice(0, 12);
    saveRecentlyViewed(recent);
    displayRecentlyViewed();
}

function isInWatchlist(imdbID) {
    const watchlist = getWatchlist();
    return watchlist.some(m => m.imdbID === imdbID);
}

function isWatched(imdbID) {
    const watched = getWatched();
    return watched.includes(imdbID);
}

function updateWatchlistCount() {
    const count = getWatchlist().length;
    watchlistCount.textContent = count;
}

async function fetchFromAPI(params) {
    const url = new URL(API_URL);
    url.searchParams.append('apikey', API_KEY);
    
    Object.keys(params).forEach(key => {
        url.searchParams.append(key, params[key]);
    });

    try {
        const response = await fetch(url);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('API Error:', error);
        return null;
    }
}

async function getMovieById(id) {
    return await fetchFromAPI({ i: id, plot: 'full' });
}

async function searchMovies(query, page = 1) {
    showSkeletonLoaders(searchResultsContainer);
    currentQuery = query;
    currentPage = page;

    const data = await fetchFromAPI({ s: query, page: page });

    if (data && data.Response === 'True') {
        totalResults = parseInt(data.totalResults);
        displaySearchResults(data.Search);
        updatePagination();
        searchResultsSection.style.display = 'block';
        
        searchResultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
        searchResultsContainer.innerHTML = '<p style="text-align: center; color: var(--light-text); grid-column: 1/-1; padding: 2rem;">No movies found. Try another search.</p>';
        searchResultsSection.style.display = 'block';
        document.getElementById('pagination').style.display = 'none';
    }
}

function displaySearchResults(movies) {
    searchResultsContainer.innerHTML = '';
    
    movies.forEach(movie => {
        const movieCard = createMovieCard(movie);
        searchResultsContainer.appendChild(movieCard);
    });
}

function createMovieCard(movie) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    
    const posterUrl = movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/300x450?text=No+Poster';
    const inWatchlist = isInWatchlist(movie.imdbID);
    const watched = isWatched(movie.imdbID);

    card.innerHTML = `
        <div class="movie-card-actions">
            <button class="movie-action-btn ${inWatchlist ? 'active' : ''}" onclick="event.stopPropagation(); toggleWatchlistItem('${movie.imdbID}', '${movie.Title.replace(/'/g, "\\'")}', '${movie.Year}', '${movie.Type}', '${posterUrl}')">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="${inWatchlist ? 'currentColor' : 'none'}">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </button>
            <button class="movie-action-btn ${watched ? 'watched' : ''}" onclick="event.stopPropagation(); toggleWatchedItem('${movie.imdbID}')">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </button>
        </div>
        <img src="${posterUrl}" alt="${movie.Title}" class="movie-poster" onclick="openMovieModal('${movie.imdbID}')">
        <div class="movie-info" onclick="openMovieModal('${movie.imdbID}')">
            <h3 class="movie-title">${movie.Title}</h3>
            <div class="movie-meta">
                <span class="movie-year">${movie.Year}</span>
                <span class="movie-type">${movie.Type}</span>
            </div>
        </div>
    `;

    return card;
}

function showSkeletonLoaders(container) {
    container.innerHTML = '';
    for (let i = 0; i < 10; i++) {
        const skeleton = document.createElement('div');
        skeleton.className = 'skeleton-card';
        skeleton.innerHTML = `
            <div class="skeleton-poster"></div>
            <div class="skeleton-info">
                <div class="skeleton-title"></div>
                <div class="skeleton-meta">
                    <div class="skeleton-text"></div>
                    <div class="skeleton-text"></div>
                </div>
            </div>
        `;
        container.appendChild(skeleton);
    }
}

async function loadTrendingMovies() {
    showSkeletonLoaders(trendingMoviesContainer);

    const moviePromises = trendingMovieIds.map(id => getMovieById(id));
    const movies = await Promise.all(moviePromises);

    trendingMoviesContainer.innerHTML = '';

    movies.forEach(movie => {
        if (movie && movie.Response === 'True') {
            const movieCard = createMovieCard({
                imdbID: movie.imdbID,
                Title: movie.Title,
                Year: movie.Year,
                Type: movie.Type,
                Poster: movie.Poster
            });
            trendingMoviesContainer.appendChild(movieCard);
        }
    });
}

async function loadHeroBanner() {
    const heroMovie = await getMovieById('tt1375666');
    
    if (heroMovie && heroMovie.Response === 'True') {
        const posterUrl = heroMovie.Poster !== 'N/A' ? heroMovie.Poster : 'https://via.placeholder.com/300x450?text=No+Poster';
        
        document.getElementById('heroPoster').src = posterUrl;
        document.getElementById('heroPoster').alt = heroMovie.Title;
        document.getElementById('heroTitle').textContent = heroMovie.Title;
        document.getElementById('heroMeta').innerHTML = `
            <span>⭐ ${heroMovie.imdbRating}</span>
            <span>${heroMovie.Year}</span>
            <span>${heroMovie.Runtime}</span>
            <span>${heroMovie.Rated}</span>
        `;
        document.getElementById('heroPlot').textContent = heroMovie.Plot;
        
        document.getElementById('heroDetailsBtn').onclick = () => openMovieModal(heroMovie.imdbID);
    }
}

function displayRecentlyViewed() {
    const recent = getRecentlyViewed();
    const container = document.getElementById('recentlyViewedMovies');
    
    if (recent.length === 0) {
        recentlyViewedSection.style.display = 'none';
        return;
    }
    
    recentlyViewedSection.style.display = 'block';
    container.innerHTML = '';
    
    recent.forEach(movie => {
        const movieCard = createMovieCard(movie);
        container.appendChild(movieCard);
    });
}

function toggleWatchlistView() {
    const watchlist = getWatchlist();
    const container = document.getElementById('watchlistMovies');
    
    if (watchlistSection.style.display === 'none' || !watchlistSection.style.display) {
        if (watchlist.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: var(--light-text); grid-column: 1/-1; padding: 2rem;">Your watchlist is empty. Add movies to watch later!</p>';
        } else {
            container.innerHTML = '';
            watchlist.forEach(movie => {
                const movieCard = createMovieCard(movie);
                container.appendChild(movieCard);
            });
        }
        watchlistSection.style.display = 'block';
        watchlistSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
        watchlistSection.style.display = 'none';
    }
}


async function openMovieModal(imdbID) {
    const movie = await getMovieById(imdbID);

    if (movie && movie.Response === 'True') {
        addToRecentlyViewed({
            imdbID: movie.imdbID,
            Title: movie.Title,
            Year: movie.Year,
            Type: movie.Type,
            Poster: movie.Poster
        });
        
        displayMovieDetails(movie);
        movieModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

async function displayMovieDetails(movie) {
    const posterUrl = movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/300x450?text=No+Poster';
    const rating = movie.imdbRating !== 'N/A' ? movie.imdbRating : 'N/A';
    const inWatchlist = isInWatchlist(movie.imdbID);
    const watched = isWatched(movie.imdbID);

    modalBody.innerHTML = `
        <div class="modal-header">
            <img src="${posterUrl}" alt="${movie.Title}" class="modal-poster">
            <div class="modal-info">
                <h2 class="modal-title">${movie.Title}</h2>
                <div class="modal-meta">
                    <div class="meta-item">
                        <span class="meta-label">Year:</span>
                        <span>${movie.Year}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Runtime:</span>
                        <span>${movie.Runtime}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Rated:</span>
                        <span>${movie.Rated}</span>
                    </div>
                </div>
                ${rating !== 'N/A' ? `
                    <div class="rating-badge">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M10 1l2.5 6.5L19 8l-5 4.5L15.5 19 10 15.5 4.5 19 6 12.5 1 8l6.5-.5L10 1z"/>
                        </svg>
                        ${rating}/10
                    </div>
                ` : ''}
                <div class="modal-actions">
                    <button class="modal-action-btn secondary ${inWatchlist ? 'active' : ''}" onclick="toggleWatchlistFromModal('${movie.imdbID}', '${movie.Title.replace(/'/g, "\\'")}', '${movie.Year}', '${movie.Type}', '${posterUrl}')">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="${inWatchlist ? 'currentColor' : 'none'}">
                            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                        ${inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
                    </button>
                    <button class="modal-action-btn secondary ${watched ? 'watched' : ''}" onclick="toggleWatchedFromModal('${movie.imdbID}')">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                        ${watched ? 'Watched' : 'Mark as Watched'}
                    </button>
                </div>
            </div>
        </div>
        
        <div class="modal-section">
            <h3>Plot</h3>
            <p>${movie.Plot !== 'N/A' ? movie.Plot : 'No plot available.'}</p>
        </div>

        <div class="modal-section">
            <h3>Details</h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
                <div>
                    <p><strong>Director:</strong> ${movie.Director}</p>
                    <p><strong>Writer:</strong> ${movie.Writer}</p>
                    <p><strong>Actors:</strong> ${movie.Actors}</p>
                </div>
                <div>
                    <p><strong>Language:</strong> ${movie.Language}</p>
                    <p><strong>Country:</strong> ${movie.Country}</p>
                    <p><strong>Awards:</strong> ${movie.Awards}</p>
                </div>
            </div>
        </div>

        ${movie.Genre !== 'N/A' ? `
            <div class="modal-section">
                <h3>Genres</h3>
                <div class="modal-tags">
                    ${movie.Genre.split(',').map(genre => `<span class="tag">${genre.trim()}</span>`).join('')}
                </div>
            </div>
        ` : ''}

        ${movie.Ratings && movie.Ratings.length > 0 ? `
            <div class="modal-section">
                <h3>Ratings</h3>
                <div class="modal-tags">
                    ${movie.Ratings.map(rating => `<span class="tag">${rating.Source}: ${rating.Value}</span>`).join('')}
                </div>
            </div>
        ` : ''}
    `;

    if (movie.Genre !== 'N/A') {
        const genre = movie.Genre.split(',')[0].trim().toLowerCase();
        loadRecommendations(genre, movie.imdbID);
    }
}

async function loadRecommendations(genre, excludeId) {
    const data = await fetchFromAPI({ s: genre, page: 1 });
    
    if (data && data.Response === 'True') {
        const recommendations = data.Search.filter(m => m.imdbID !== excludeId).slice(0, 6);
        
        if (recommendations.length > 0) {
            const recommendationsHTML = `
                <div class="recommendations-section">
                    <h3>More Like This</h3>
                    <div class="recommendations-grid">
                        ${recommendations.map(movie => `
                            <div class="recommendation-card" onclick="openMovieModal('${movie.imdbID}')">
                                <img src="${movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/140x210?text=No+Poster'}" alt="${movie.Title}">
                                <p>${movie.Title}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
            modalBody.insertAdjacentHTML('beforeend', recommendationsHTML);
        }
    }
}

function closeModal() {
    movieModal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

function toggleWatchlistItem(imdbID, title, year, type, poster) {
    if (isInWatchlist(imdbID)) {
        removeFromWatchlist(imdbID);
    } else {
        addToWatchlist({ imdbID, Title: title, Year: year, Type: type, Poster: poster });
    }
    
    if (currentQuery) {
        searchMovies(currentQuery, currentPage);
    } else {
        loadTrendingMovies();
    }
    
    if (watchlistSection.style.display !== 'none') {
        toggleWatchlistView();
        toggleWatchlistView();
    }
}

function toggleWatchlistFromModal(imdbID, title, year, type, poster) {
    toggleWatchlistItem(imdbID, title, year, type, poster);
    openMovieModal(imdbID);
}

function toggleWatchedItem(imdbID) {
    toggleWatched(imdbID);
    
    if (currentQuery) {
        searchMovies(currentQuery, currentPage);
    } else {
        loadTrendingMovies();
    }
}

function toggleWatchedFromModal(imdbID) {
    toggleWatched(imdbID);
    openMovieModal(imdbID);
}

function updatePagination() {
    const totalPages = Math.ceil(totalResults / 10);
    const pagination = document.getElementById('pagination');
    
    if (totalPages <= 1) {
        pagination.style.display = 'none';
        return;
    }
    
    pagination.style.display = 'flex';
    
    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === totalPages;

    pageNumbers.innerHTML = '';
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage < maxVisiblePages - 1) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    if (startPage > 1) {
        addPageNumber(1);
        if (startPage > 2) {
            const ellipsis = document.createElement('span');
            ellipsis.textContent = '...';
            ellipsis.style.padding = '0.625rem 0.5rem';
            ellipsis.style.color = 'var(--light-text)';
            pageNumbers.appendChild(ellipsis);
        }
    }

    for (let i = startPage; i <= endPage; i++) {
        addPageNumber(i);
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            const ellipsis = document.createElement('span');
            ellipsis.textContent = '...';
            ellipsis.style.padding = '0.625rem 0.5rem';
            ellipsis.style.color = 'var(--light-text)';
            pageNumbers.appendChild(ellipsis);
        }
        addPageNumber(totalPages);
    }
}

function addPageNumber(pageNum) {
    const pageBtn = document.createElement('button');
    pageBtn.className = 'page-number';
    pageBtn.textContent = pageNum;
    
    if (pageNum === currentPage) {
        pageBtn.classList.add('active');
    }
    
    pageBtn.addEventListener('click', () => {
        currentPage = pageNum;
        searchMovies(currentQuery, currentPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    
    if (window.innerWidth <= 768) {
        document.querySelector('.dropdown-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            document.querySelector('.dropdown').classList.toggle('active');
        });
    }
    
    pageNumbers.appendChild(pageBtn);
}

function handleSearch() {
    const query = searchInput.value.trim();
    if (query) {
        currentPage = 1;
        currentCategory = '';
        sectionTitle.textContent = 'Search Results';
        searchMovies(query, currentPage);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadHeroBanner();
    loadTrendingMovies();
    displayRecentlyViewed();
    updateWatchlistCount();
});
