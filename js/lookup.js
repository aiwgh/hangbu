let db = null;
let allData = [];
let headers = [];

const statusContainer = document.getElementById('status-container');
const resultsContainer = document.getElementById('results-container');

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

// Tab logic
const tabs = document.querySelectorAll('.search-tab');
const wrappers = document.querySelectorAll('.search-box-wrapper');

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const mode = tab.getAttribute('data-mode');
        
        // Update tabs
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        // Update wrappers
        wrappers.forEach(w => w.classList.remove('active'));
        document.getElementById(`${mode}-search-wrapper`).classList.add('active');
        
        // Clear results when switching modes
        resultsContainer.innerHTML = '';
    });
});

// Initialize SQL.js
async function initDb() {
    // Check if running via file:// protocol
    if (window.location.protocol === 'file:') {
        statusContainer.innerHTML = `
            <div style="color: #fbbf24; background: rgba(251, 191, 36, 0.1); padding: 1rem; border-radius: 8px; border: 1px solid #fbbf24; margin-bottom: 1rem;">
                <strong>Lỗi bảo mật trình duyệt:</strong><br>
                Trang web đang chạy qua giao thức <code>file://</code>. Trình duyệt không cho phép tải dữ liệu SQLite từ ổ cứng vì lý do bảo mật.<br><br>
                <strong>Giải pháp:</strong> Bạn cần chạy trang web qua một <strong>Web Server</strong> (ví dụ: dùng Live Server trong VS Code hoặc lệnh <code>python -m http.server</code>).
            </div>
        `;
        return;
    }

    try {
        const sqlPromise = initSqlJs({
            locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
        });
        
        const dataPromise = fetch('database.sqlite').then(res => res.arrayBuffer());
        
        const [SQL, buf] = await Promise.all([sqlPromise, dataPromise]);
        
        db = new SQL.Database(new Uint8Array(buf));
        
        // Load all data into memory for faster search (if DB is small)
        // Or we can just query the DB directly on each search
        const result = db.exec("SELECT * FROM my_table");
        
        if (result.length > 0) {
            const rawData = result[0].values;
            
            // Find the header row (the first row that has 'Order Number' or similar)
            let headerIndex = -1;
            for (let i = 0; i < rawData.length; i++) {
                if (rawData[i].includes('Order Number')) {
                    headerIndex = i;
                    break;
                }
            }
            
            if (headerIndex !== -1) {
                headers = rawData[headerIndex];
                // Map data to objects, skipping rows before and including the header
                allData = rawData.slice(headerIndex + 1).filter(row => row.some(cell => cell !== null)).map(row => {
                    let obj = {};
                    headers.forEach((header, index) => {
                        obj[header] = row[index];
                    });
                    return obj;
                });
            } else {
                // If no clear header found, use generic ones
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
        
        statusContainer.innerHTML = 'Sẵn sàng tra cứu. Tổng cộng ' + allData.length + ' dòng dữ liệu.';
        setTimeout(() => {
            statusContainer.style.display = 'none';
        }, 3000);
        
    } catch (err) {
        console.error(err);
        statusContainer.innerHTML = '<span style="color: #ef4444;">Lỗi: Không thể tải cơ sở dữ liệu. Vui lòng kiểm tra lại file database.sqlite.</span>';
    }
}

function performGlobalSearch() {
    const keyword = searchInput.value.trim().toLowerCase();
    if (!keyword) {
        resultsContainer.innerHTML = '<div class="status-message">Vui lòng nhập từ khóa để tìm kiếm.</div>';
        return;
    }
    
    const filtered = allData.filter(item => {
        return Object.values(item).some(val => 
            val !== null && String(val).toLowerCase().includes(keyword)
        );
    });
    
    renderResults(filtered);
}

function performItemColorSearch() {
    const itemVal = inputItem.value.trim().toLowerCase();
    const colorVal = inputColor.value.trim().toLowerCase();
    
    if (!itemVal && !colorVal) {
        resultsContainer.innerHTML = '<div class="status-message">Vui lòng nhập ITEM và COLOR.</div>';
        return;
    }
    
    const filtered = allData.filter(row => {
        const matchItem = itemVal ? (row['ITEM'] && String(row['ITEM']).toLowerCase().includes(itemVal)) : true;
        const matchColor = colorVal ? (row['COLOR'] && String(row['COLOR']).toLowerCase().includes(colorVal)) : true;
        return matchItem && matchColor;
    });

    // Custom display for ITEM+COLOR search: return SPEC, min_size, max_size
    const customResults = filtered.map(row => ({
        'SPEC': row['SPEC'],
        'MIN SIZE': row['min_size'],
        'MAX SIZE': row['max_size'],
        'ITEM': row['ITEM'], // keep for context
        'COLOR': row['COLOR'] // keep for context
    }));
    
    renderResults(customResults);
}

function performSpecSearch() {
    const specVal = inputSpec.value.trim().toLowerCase();
    
    if (!specVal) {
        resultsContainer.innerHTML = '<div class="status-message">Vui lòng nhập giá trị SPEC.</div>';
        return;
    }
    
    const filtered = allData.filter(row => {
        return row['SPEC'] && String(row['SPEC']).toLowerCase().includes(specVal);
    });

    // Custom display for SPEC search: return ITEM, COLOR, min_size, max_size
    const customResults = filtered.map(row => ({
        'ITEM': row['ITEM'],
        'COLOR': row['COLOR'],
        'MIN SIZE': row['min_size'],
        'MAX SIZE': row['max_size'],
        'SPEC': row['SPEC'] // keep for context
    }));
    
    renderResults(customResults);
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
                gridHtml += `
                    <div class="result-field">
                        <span class="field-label">${key}</span>
                        <span class="field-value">${value}</span>
                    </div>
                `;
            }
        }
        gridHtml += '</div>';
        
        card.innerHTML = gridHtml;
        resultsContainer.appendChild(card);
    });
}

searchButton.addEventListener('click', performGlobalSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performGlobalSearch();
});

btnSearchItemColor.addEventListener('click', performItemColorSearch);
[inputItem, inputColor].forEach(input => {
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performItemColorSearch();
    });
});

btnSearchSpec.addEventListener('click', performSpecSearch);
inputSpec.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSpecSearch();
});

// Load DB on start
initDb();
