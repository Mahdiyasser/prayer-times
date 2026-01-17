const API_KEY = 'API_KEY';
let currentCity = 'damanhour';
let countdownInterval = null;

// JSONP Callback
window.processPrayerData = function(data) {
    if (data.status_code !== 1) {
        alert("Error: " + data.status_description);
        return;
    }
    updateView(data);
};

function callAPI(type, city) {
    const old = document.getElementById('jsonp_tag');
    if (old) old.remove();
    const s = document.createElement('script');
    s.id = 'jsonp_tag';
    s.src = `https://muslimsalat.com/${city}/${type}.json?key=${API_KEY}&jsoncallback=processPrayerData`;
    document.body.appendChild(s);
}

function updateView(data) {
    // Correctly using city and country fields from API
    document.getElementById('locationName').innerText = `${data.city}, ${data.country}`;
    document.getElementById('currentDate').innerText = data.items[0].date_for;
    document.getElementById('temp').innerText = data.today_weather.temperature;
    document.getElementById('qiblaDir').innerText = data.qibla_direction;
    
    // Fixed Map URL - using the actual city/country for the query
    const mapQuery = encodeURIComponent(`${data.city}, ${data.country}`);
    document.getElementById('mapFrame').src = `https://maps.google.com/maps?q=${mapQuery}&t=&z=13&ie=UTF8&iwloc=&output=embed`;

    if (data.for === 'daily') {
        renderDaily(data);
    } else {
        renderTable(data);
    }
    startCountdown(data.items[0]);
}

function renderDaily(data) {
    const item = data.items[0];
    const grid = document.getElementById('dailyGrid');
    const prayers = ['Fajr', 'Shurooq', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    grid.innerHTML = '';
    
    prayers.forEach(p => {
        const key = p.toLowerCase();
        const card = document.createElement('div');
        card.className = 'p-card glass';
        card.id = `card-${key}`;
        card.innerHTML = `
            <div class="p-label">${p}</div>
            <div class="p-time">${item[key]}</div>
        `;
        grid.appendChild(card);
    });
}

function renderTable(data) {
    const tbody = document.getElementById('tableBody');
    tbody.innerHTML = '';
    data.items.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${item.date_for}</td>
            <td>${item.fajr}</td>
            <td>${item.shurooq}</td>
            <td>${item.dhuhr}</td>
            <td>${item.asr}</td>
            <td>${item.maghrib}</td>
            <td>${item.isha}</td>
        `;
        tbody.appendChild(tr);
    });
}

function startCountdown(times) {
    if (countdownInterval) clearInterval(countdownInterval);
    
    countdownInterval = setInterval(() => {
        const now = new Date();
        const schedule = [
            { k: 'fajr', t: parsePTime(times.fajr) },
            { k: 'dhuhr', t: parsePTime(times.dhuhr) },
            { k: 'asr', t: parsePTime(times.asr) },
            { k: 'maghrib', t: parsePTime(times.maghrib) },
            { k: 'isha', t: parsePTime(times.isha) }
        ];

        let next = null;
        let activeKey = null;

        for (let i = 0; i < schedule.length; i++) {
            if (schedule[i].t > now) {
                next = schedule[i].t;
                break;
            }
            activeKey = schedule[i].k;
        }

        document.querySelectorAll('.p-card').forEach(c => c.classList.remove('active'));
        if (activeKey) {
            const activeCard = document.getElementById(`card-${activeKey}`);
            if (activeCard) activeCard.classList.add('active');
        }

        if (next) {
            const diff = next - now;
            const h = Math.floor(diff / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);
            document.getElementById('countdownTimer').innerText = 
                `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
            document.getElementById('progressBar').style.width = `${100 - (diff / (4 * 3600000) * 100)}%`;
        }
    }, 1000);
}

function parsePTime(ts) {
    const [t, m] = ts.split(' ');
    let [h, min] = t.split(':').map(Number);
    if (m === 'pm' && h !== 12) h += 12;
    if (m === 'am' && h === 12) h = 0;
    const d = new Date();
    d.setHours(h, min, 0);
    return d;
}

document.getElementById('searchBtn').onclick = () => {
    const v = document.getElementById('cityInput').value;
    if (v) {
        currentCity = v;
        callAPI('daily', v);
    }
};

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const type = btn.getAttribute('data-view');
        document.getElementById('dailyView').classList.toggle('hidden', type !== 'daily');
        document.getElementById('tableView').classList.toggle('hidden', type === 'daily');
        callAPI(type, currentCity);
    };
});

// Initial Call
callAPI('daily', currentCity);
