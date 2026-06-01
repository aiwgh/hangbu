/**
 * Module xử lý nghiệp vụ cho Quy cách Hộp
 */
export const QuyCachHopLogic = {
    /**
     * Phân tích giá trị kích thước từ chuỗi (US: 7h -> 7.5, JP: 23.5 -> 23.5)
     */
    parseSize(sizeStr) {
        if (sizeStr === null || sizeStr === undefined || sizeStr === '') return -1;
        if (typeof sizeStr === 'number') return sizeStr;
        
        let str = String(sizeStr).toLowerCase().trim();
        if (str.endsWith('h')) {
            let val = parseFloat(str.replace('h', ''));
            return isNaN(val) ? -1 : val + 0.5;
        }
        let val = parseFloat(str);
        return isNaN(val) ? -1 : val;
    },

    /**
     * Logic tìm kiếm tùy chỉnh cho ITEM + COLOR
     */
    searchItemColor(allData, itemVal, colorVal) {
        return allData.filter(row => {
            const matchItem = itemVal ? (row['ITEM'] && String(row['ITEM']).toLowerCase().includes(itemVal)) : true;
            const matchColor = colorVal ? (row['COLOR'] && String(row['COLOR']).toLowerCase().includes(colorVal)) : true;
            return matchItem && matchColor;
        }).map(row => ({
            'SPEC': row['SPEC'],
            'MIN SIZE': row['min_size'],
            'MAX SIZE': row['max_size'],
            'ITEM': row['ITEM'],
            'COLOR': row['COLOR']
        }));
    },

    /**
     * Logic tìm kiếm tùy chỉnh cho SPEC
     */
    searchSpec(allData, specVal) {
        return allData.filter(row => {
            return row['SPEC'] && String(row['SPEC']).toLowerCase().includes(specVal);
        }).map(row => ({
            'ITEM': row['ITEM'],
            'COLOR': row['COLOR'],
            'MIN SIZE': row['min_size'],
            'MAX SIZE': row['max_size'],
            'SPEC': row['SPEC']
        }));
    }
};
