const API_KEY = '5b877cfe';
const BASE_URL = 'https://www.omdbapi.com/';

const searchInput = document.getElementById('searchInput');
const clearBtn = document.getElementById('clearBtn');
const statusMessage = document.getElementById('statusMessage');
const resultsGrid = document.getElementById('resultsGrid');

let debounceTimer = null;
let currentController = null;

// Заглушка, якщо у фільму відсутній постер
const FALLBACK_POSTER = 'https://placehold.co/300x450/1e293b/94a3b8?text=No+Poster';

// Словник для перекладу типів контенту
const TYPE_LABELS = {
    movie: 'Фільм',
    series: 'Серіал',
    episode: 'Епізод',
    game: 'Гра'
};


searchInput.addEventListener('input', (event) => {
    const query = event.target.value.trim();


    clearBtn.hidden = query.length === 0;


    clearTimeout(debounceTimer);

    if (query.length === 0) {
        resetUI('Введіть щонайменше 3 символи для початку пошуку...');
        return;
    }

    if (query.length < 3) {
        resetUI('Введіть ще трохи символів (мінімум 3)...');
        return;
    }

    // Очікування 400 мс після зупинки друку, щоб не спамити запитами до API
    debounceTimer = setTimeout(() => {
        fetchMovies(query);
    }, 400);
});

// Кнопка швидкого очищення поля
clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearBtn.hidden = true;
    searchInput.focus();
    resetUI('Введіть щонайменше 3 символи для початку пошуку...');
});

// Асинхронний запит до OMDb API
async function fetchMovies(query) {
    // Якщо попередній запит ще виконується — скасовуємо його (захист від race condition)
    if (currentController) {
        currentController.abort();
    }
    currentController = new AbortController();

    setStatus('Пошук...', 'loading');

    try {
        const url = `${BASE_URL}?apikey=${API_KEY}&s=${encodeURIComponent(query)}`;
        const response = await fetch(url, { signal: currentController.signal });


        if (!response.ok) {
            throw new Error(`Помилка сервера (HTTP ${response.status})`);
        }

        const data = await response.json();

        if (data.Response === 'False') {
            handleApiError(data.Error);
            return;
        }

        renderMovies(data.Search);
        setStatus(`Знайдено результатів: ${data.totalResults} (показано перші ${data.Search.length})`);

    } catch (error) {
        if (error.name === 'AbortError') return;

        resultsGrid.innerHTML = '';
        setStatus('Не вдалося з’єднатися з сервером. Перевірте інтернет-з’єднання.', 'error');
        console.error('Fetch error:', error);
    }
}


function handleApiError(apiError) {
    resultsGrid.innerHTML = '';

    const errorMap = {
        'Movie not found!': 'За вашим запитом нічого не знайдено. Спробуйте змінити назву.',
        'Too many results.': 'Занадто багато результатів. Уточніть назву фільму.',
        'Invalid API key!': 'Помилка авторизації: недійсний API-ключ.'
    };

    const userFriendlyMessage = errorMap[apiError] || `Помилка API: ${apiError}`;
    setStatus(userFriendlyMessage, 'error');
}

// Рендеринг карток фільмів
function renderMovies(movies) {
    resultsGrid.innerHTML = '';

    const fragment = document.createDocumentFragment();

    movies.forEach((movie) => {
        const card = document.createElement('article');
        card.className = 'movie-card';

        const posterSrc = movie.Poster !== 'N/A' ? movie.Poster : FALLBACK_POSTER;
        const typeLabel = TYPE_LABELS[movie.Type] || movie.Type;

        card.innerHTML = `
            <div class="poster-wrapper">
                <img 
                    src="${posterSrc}" 
                    alt="Постер: ${escapeHTML(movie.Title)}" 
                    loading="lazy"
                    onerror="this.onerror=null; this.src='${FALLBACK_POSTER}';"
                >
            </div>
            <div class="movie-info">
                <h2 class="movie-title">${escapeHTML(movie.Title)}</h2>
                <div class="movie-meta">
                    <span>📅 ${escapeHTML(movie.Year)}</span>
                    <span class="badge">${escapeHTML(typeLabel)}</span>
                </div>
            </div>
        `;

        fragment.appendChild(card);
    });

    resultsGrid.appendChild(fragment);
}


function setStatus(message, type = '') {
    statusMessage.textContent = message;
    statusMessage.className = 'status-message';
    if (type) {
        statusMessage.classList.add(type);
    }
}

function resetUI(message) {
    if (currentController) currentController.abort();
    resultsGrid.innerHTML = '';
    setStatus(message);
}

// Захист від XSS при вставці даних з API в HTML
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}