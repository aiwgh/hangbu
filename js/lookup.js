import DB_CONFIG from './db-config.js';

let db = null;
let allData = [];
let headers = [];
let currentModule = null;
let currentConfig = null;

const statusContainer = document.getElementById('status-container');
const resultsContainer = document.getElementById('results-container');
const dbSelector = document.getElementById('db-selector');
const searchInterface = document.getElementById('search-interface');
const dbTitle = document.getElementById('db-title');
const updateInfo = document.getElementById('update-info');
const statusBadge = document.getElementById('status-badge');
const updateTimeElement = document.getElementById('update-time');
const refreshDbBtn = document.getElementById('refresh-db');

// Elements for Global Search
const searchInput = document.getElementById('search-input');
const searchButton = document.getElementById('search-button');

// Elements for ITEM + COLOR Search
const inputItem = document.getElementById('input-item');
const inputColor = document.getElementById('input-color');
const btnSearchItemColor = document.getElementById('btn-search-item-color');

// Elements for SPEC Search
const inputSpec = document.getElementById('input-spec');
const btnSearchSpec = document.getElementById('btn-search-spec');

// Sort Control
const sortOrderSelect = document.getElementById('sort-order');

// Tab logic
const tabs = document.querySelectorAll('.search-tab');
const wrappers = document.querySelectorAll('.search-box-wrapper');

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const mode = tab.getAttribute('data-mode');
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        wrappers.forEach(w => w.classList.remove('active'));
        document.getElementById(`${mode}-search-wrapper`).classList.add('active');
        resultsContainer.innerHTML = '';
    });
});

/**
 * Hiển thị danh sách Database để chọn
 */
function initDbSelector() {
    dbSelector.innerHTML = '';
    DB_CONFIG.forEach(config => {
        const card = document.createElement('div');
        card.className = 'card glass db-card';
        card.innerHTML = `
            <h3>${config.name}</h3>
            <p>${config.description}</p>
        `;
        card.onclick = () => loadDatabase(config);
        dbSelector.appendChild(card);
    });
}

/**
 * Nạp Database và Module xử lý tương ứng
 */
async function loadDatabase(config) {
    currentConfig = config;
    // Reset giao diện
    statusContainer.style.display = 'block';
    statusContainer.innerHTML = '<div class="loading-spinner"></div> Đang khởi tạo ' + config.name + '...';
    searchInterface.classList.remove('active');
    updateInfo.classList.remove('active');
    resultsContainer.innerHTML = '';
    
    // Highlight card được chọn
    document.querySelectorAll('.db-card').forEach(c => c.classList.remove('active'));
    // Note: We need to handle the event or find the card
    const selectedCard = Array.from(document.querySelectorAll('.db-card')).find(c => c.querySelector('h3').innerText === config.name);
    if (selectedCard) selectedCard.classList.add('active');

    try {
        // 1. Nạp Module logic động
        const module = await import('./modules/' + config.modulePath.split('/').pop());
        currentModule = Object.values(module)[0]; 

        // 2. Nạp file SQLite và lấy Header thời gian
        const sqlPromise = initSqlJs({
            locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
        });
        
        const response = await fetch(config.dbPath);
        const lastModified = response.headers.get('Last-Modified');
        const buf = await response.arrayBuffer();
        
        const [SQL] = await Promise.all([sqlPromise]);
        
        db = new SQL.Database(new Uint8Array(buf));
        
        // Cập nhật thời gian cập nhật cuối
        let updateTimestamp = null;
        
        // Ưu tiên lấy từ bảng metadata trong DB
        try {
            const metaResult = db.exec("SELECT last_updated FROM metadata");
            if (metaResult.length > 0 && metaResult[0].values.length > 0) {
                updateTimestamp = metaResult[0].values[0][0];
            }
        } catch (e) {
            console.log("Không tìm thấy bảng metadata, sử dụng header HTTP.");
        }

        // Nếu không có trong DB, sử dụng Header HTTP
        if (!updateTimestamp && lastModified) {
            updateTimestamp = lastModified;
        }

        if (updateTimestamp) {
            const date = new Date(updateTimestamp);
            const now = new Date();
            const diffMs = now - date;
            const diffHours = diffMs / (1000 * 60 * 60);
            
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = date.getFullYear();
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            
            updateTimeElement.innerText = `Cập nhật lần cuối: ${day}/${month}/${year} ${hours}:${minutes}`;
            
            if (diffHours <= 24) {
                statusBadge.innerText = 'Dữ liệu mới';
                statusBadge.className = 'status-badge status-new';
            } else {
                statusBadge.innerText = 'Dữ liệu cũ';
                statusBadge.className = 'status-badge status-old';
            }
            updateInfo.classList.add('active');
        }

        const result = db.exec("SELECT * FROM my_table");
        
        if (result.length > 0) {
            const rawData = result[0].values;
            let headerIndex = -1;
            for (let i = 0; i < rawData.length; i++) {
                if (rawData[i].includes('Order Number')) {
                    headerIndex = i;
                    break;
                }
            }
            
            if (headerIndex !== -1) {
                headers = rawData[headerIndex];
                allData = rawData.slice(headerIndex + 1).filter(row => row.some(cell => cell !== null)).map(row => {
                    let obj = {};
                    headers.forEach((header, index) => {
                        obj[header] = row[index];
                    });
                    return obj;
                });
            } else {
                headers = result[0].columns;
                allData = rawData.map(row => {
                    let obj = {};
                    headers.forEach((header, index) => {
                        obj[header] = row[index];
                    });
                    return obj;
                });
            }
        }
        
        // Cập nhật UI sau khi nạp thành công
        dbTitle.innerText = 'Chủ đề: ' + config.name;
        searchInterface.classList.add('active');
        statusContainer.innerHTML = 'Đã nạp ' + config.name + '. Sẵn sàng tra cứu ' + allData.length + ' dòng.';
        setTimeout(() => statusContainer.style.display = 'none', 3000);

        // Tùy chỉnh các Tab theo Database (nếu là quycachhop thì hiện các tab custom)
        const customTabs = [document.getElementById('tab-custom-1'), document.getElementById('tab-custom-2')];
        if (config.id === 'quycachhop') {
            customTabs.forEach(t => t.style.display = 'block');
        } else {
            customTabs.forEach(t => t.style.display = 'none');
            tabs[0].click(); // Về tab tổng thể
        }

    } catch (err) {
        console.error(err);
        statusContainer.innerHTML = '<span style="color: #ef4444;">Lỗi: Không thể nạp ' + config.name + '.</span>';
    }
}

/**
 * Sắp xếp và tìm kiếm
 */
function applySorting(data) {
    const order = sortOrderSelect.value;
    if (order === 'none' || !currentModule || !currentModule.parseSize) return data;
    
    return [...data].sort((a, b) => {
        const sizeA = currentModule.parseSize(a['min_size'] || a['MIN SIZE']);
        const sizeB = currentModule.parseSize(b['min_size'] || b['MIN SIZE']);
        if (sizeA === sizeB) return 0;
        return order === 'asc' ? sizeA - sizeB : sizeB - sizeA;
    });
}

function performGlobalSearch() {
    const keyword = searchInput.value.trim().toLowerCase();
    if (!keyword) {
        resultsContainer.innerHTML = '<div class="status-message">Vui lòng nhập từ khóa để tìm kiếm.</div>';
        return;
    }
    let filtered = allData.filter(item => Object.values(item).some(val => val !== null && String(val).toLowerCase().includes(keyword)));
    filtered = applySorting(filtered);
    renderResults(filtered);
}

function performItemColorSearch() {
    if (!currentModule || !currentModule.searchItemColor) return;
    const results = currentModule.searchItemColor(allData, inputItem.value.trim().toLowerCase(), inputColor.value.trim().toLowerCase());
    renderResults(applySorting(results));
}

function performSpecSearch() {
    if (!currentModule || !currentModule.searchSpec) return;
    const results = currentModule.searchSpec(allData, inputSpec.value.trim().toLowerCase());
    renderResults(applySorting(results));
}

function renderResults(data) {
    resultsContainer.innerHTML = '';
    if (data.length === 0) {
        resultsContainer.innerHTML = '<div class="status-message">Không tìm thấy kết quả nào phù hợp.</div>';
        return;
    }
    data.forEach(item => {
        const card = document.createElement('div');
        card.className = 'card glass result-item';
        let gridHtml = '<div class="result-grid">';
        for (const [key, value] of Object.entries(item)) {
            if (value !== null && value !== undefined && value !== '') {
                gridHtml += `<div class="result-field"><span class="field-label">${key}</span><span class="field-value">${value}</span></div>`;
            }
        }
        gridHtml += '</div>';
        card.innerHTML = gridHtml;
        resultsContainer.appendChild(card);
    });
}

// Event Listeners
searchButton.addEventListener('click', performGlobalSearch);
searchInput.addEventListener('keypress', (e) => e.key === 'Enter' && performGlobalSearch());
btnSearchItemColor.addEventListener('click', performItemColorSearch);
[inputItem, inputColor].forEach(input => input.addEventListener('keypress', (e) => e.key === 'Enter' && performItemColorSearch()));
btnSearchSpec.addEventListener('click', performSpecSearch);
inputSpec.addEventListener('keypress', (e) => e.key === 'Enter' && performSpecSearch());
sortOrderSelect.addEventListener('change', () => {
    const activeTab = document.querySelector('.search-tab.active');
    const mode = activeTab.getAttribute('data-mode');
    if (mode === 'global') performGlobalSearch();
    else if (mode === 'item-color') performItemColorSearch();
    else if (mode === 'spec') performSpecSearch();
});

refreshDbBtn.addEventListener('click', () => {
    if (currentConfig) {
        loadDatabase(currentConfig);
    }
});

// Kiểm tra protocol và khởi tạo
if (window.location.protocol === 'file:') {
    statusContainer.innerHTML = '<div style="color: #fbbf24; border: 1px solid #fbbf24; padding: 1rem; border-radius: 8px;">Lỗi: Cần chạy qua Web Server để nạp Module và Database.</div>';
} else {
    initDbSelector();
}
