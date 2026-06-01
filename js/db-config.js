/**
 * Cấu hình danh sách các Database và Module xử lý tương ứng
 */
const DB_CONFIG = [
    {
        id: 'quycachhop',
        name: 'Dữ liệu Quy cách Hộp',
        dbPath: 'data/quycachhop.sqlite',
        modulePath: 'js/modules/quycachhop-logic.js',
        description: 'Tra cứu quy cách hộp, vật tư và kích thước giày.'
    }
    // Dễ dàng thêm database mới ở đây:
    // {
    //     id: 'nhansu',
    //     name: 'Quản lý Nhân sự',
    //     dbPath: 'data/nhansu.sqlite',
    //     modulePath: 'js/modules/nhansu-logic.js',
    //     description: 'Thông tin nhân viên và chấm công.'
    // }
];

export default DB_CONFIG;
