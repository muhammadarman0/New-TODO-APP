document.addEventListener('DOMContentLoaded', () => {
    // ---- DOM Elements ----
    const loader = document.getElementById('loader');
    const todoInput = document.getElementById('todo-input');
    const addBtn = document.getElementById('add-btn');
    const todoList = document.getElementById('todo-list');
    const emptyState = document.getElementById('empty-state');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const deleteAllBtn = document.getElementById('delete-all-btn');
    const dateDisplay = document.getElementById('date-text');
    const weatherSelect = document.getElementById('weather-select');
    const weatherDisplay = document.getElementById('weather-display');

    // ---- State ----
    let todos = JSON.parse(localStorage.getItem('visionos_todos')) || [];
    let currentFilter = 'all';

    // ---- Initialization ----
    initApp();

    function initApp() {
        // Hide loader after book animation flips
        setTimeout(() => {
            if (loader) loader.classList.add('hidden');
        }, 3000);

        // Render Date
        const options = { weekday: 'long', month: 'long', day: 'numeric' };
        dateDisplay.textContent = new Date().toLocaleDateString(undefined, options);

        // Fetch Weather
        initWeather();

        // Render Data
        renderTodos();
    }

    // ---- Weather ----
    function initWeather() {
        const savedLocation = localStorage.getItem('weather_vision_pref') || 'auto';
        weatherSelect.value = savedLocation;
        fetchWeather(savedLocation);

        weatherSelect.addEventListener('change', (e) => {
            const val = e.target.value;
            localStorage.setItem('weather_vision_pref', val);
            fetchWeather(val);
        });
    }

    async function fetchWeather(loc) {
        weatherDisplay.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Loading...';
        try {
            let lat, lon;
            if (loc === 'auto') {
                if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                        (pos) => { lat = pos.coords.latitude; lon = pos.coords.longitude; getWeather(lat, lon); },
                        () => { getWeather(40.7128, -74.0060); weatherSelect.value = "40.7128,-74.0060"; }
                    );
                    return;
                } else {
                    lat = 40.7128; lon = -74.0060;
                }
            } else {
                [lat, lon] = loc.split(',');
            }
            await getWeather(lat, lon);
        } catch (e) {
            weatherDisplay.innerHTML = 'Unavailable';
        }
    }

    async function getWeather(lat, lon) {
        try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
            const res = await fetch(url);
            const data = await res.json();
            
            const temp = Math.round(data.current_weather.temperature);
            const code = data.current_weather.weathercode;
            const isDay = data.current_weather.is_day;
            
            let icon = 'fa-sun';
            let color = '#fde047'; // yellow
            
            if (code >= 1 && code <= 3) { icon = 'fa-cloud-sun'; }
            if (code >= 45 && code <= 48) { icon = 'fa-smog'; color = '#d1d5db'; }
            if (code >= 51 && code <= 67) { icon = 'fa-cloud-rain'; color = '#93c5fd'; }
            if (code >= 71 && code <= 77) { icon = 'fa-snowflake'; color = '#ffffff'; }
            if (code >= 80 && code <= 82) { icon = 'fa-cloud-showers-heavy'; color = '#60a5fa'; }
            if (code >= 95) { icon = 'fa-bolt'; color = '#facc15'; }

            if (!isDay && icon === 'fa-sun') { icon = 'fa-moon'; color = '#cbd5e1'; }
            if (!isDay && icon === 'fa-cloud-sun') { icon = 'fa-cloud-moon'; color = '#cbd5e1'; }

            weatherDisplay.innerHTML = `<i class="fas ${icon}" style="color:${color}"></i> ${temp}°C`;
        } catch (e) {
            weatherDisplay.innerHTML = 'Error';
        }
    }

    // ---- Core Logic ----
    function saveTodos() {
        localStorage.setItem('visionos_todos', JSON.stringify(todos));
    }

    addBtn.addEventListener('click', addTodo);
    todoInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTodo();
    });

    function addTodo() {
        const text = todoInput.value.trim();
        if (text) {
            todos.unshift({ id: Date.now().toString(), text, completed: false });
            todoInput.value = '';
            saveTodos(); renderTodos();
        }
    }

    window.toggleTodo = function(id) {
        todos = todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
        saveTodos(); renderTodos();
    }

    window.deleteTodo = function(id) {
        todos = todos.filter(t => t.id !== id);
        saveTodos(); renderTodos();
    }

    window.editTodo = function(id) {
        const todo = todos.find(t => t.id === id);
        if (!todo) return;
        const newText = prompt('Update Task:', todo.text);
        if (newText !== null && newText.trim() !== '') {
            todos = todos.map(t => t.id === id ? { ...t, text: newText.trim() } : t);
            saveTodos(); renderTodos();
        }
    }

    deleteAllBtn.addEventListener('click', () => {
        if (todos.length === 0) return;
        if (confirm('Clear ALL tasks? This action cannot be undone.')) {
            todos = [];
            saveTodos(); renderTodos();
        }
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTodos();
        });
    });

    function renderTodos() {
        todoList.innerHTML = '';
        let filtered = todos;
        
        if (currentFilter === 'pending') {
            filtered = todos.filter(t => !t.completed);
        } else if (currentFilter === 'completed') {
            filtered = todos.filter(t => t.completed);
        }

        if (filtered.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            filtered.forEach((todo, index) => {
                const li = document.createElement('li');
                li.className = `task-item ${todo.completed ? 'completed' : ''}`;
                li.style.animationDelay = `${index * 0.05}s`;
                
                li.innerHTML = `
                    <input type="checkbox" class="check-container" ${todo.completed ? 'checked' : ''} onchange="toggleTodo('${todo.id}')">
                    <span class="task-text">${escapeHTML(todo.text)}</span>
                    <div class="task-actions">
                        <button class="action-icon edit" onclick="editTodo('${todo.id}')" title="Edit">
                            <i class="fas fa-pen"></i>
                        </button>
                        <button class="action-icon delete" onclick="deleteTodo('${todo.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                `;
                todoList.appendChild(li);
            });
        }
    }

    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
});
