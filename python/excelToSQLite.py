import pandas as pd
import sqlite3

# 1 Excel mới của tháng Excel mới của tháng
excel_file = 'python/t6.xls'
df = pd.read_excel(excel_file)  

# Cách A: Xuất ra SQLite (Tối ưu cho Web)
conn = sqlite3.connect('database.sqlite')
df.to_sql('my_table', conn, if_exists='replace', index=False)
conn.close()

# Cách B: Xuất ra JSON (Nếu thích đơn giản)
# df.to_json('data.json', orient='records', force_ascii=False)

print("Đã chuyển đổi xong! Giờ hãy push file mới lên GitHub.")