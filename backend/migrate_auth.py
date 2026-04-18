import sqlite3
from datetime import date

conn = sqlite3.connect('finance.db')
cursor = conn.cursor()

# Create users table
try:
    cursor.execute('''
        CREATE TABLE users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username VARCHAR UNIQUE NOT NULL,
            email VARCHAR UNIQUE,
            hashed_password VARCHAR NOT NULL,
            full_name VARCHAR,
            role VARCHAR NOT NULL,
            is_active VARCHAR DEFAULT 'active',
            created_at DATE,
            created_by_id INTEGER,
            FOREIGN KEY (created_by_id) REFERENCES users(id)
        )
    ''')
    print('Created users table')
except Exception as e:
    print(f'Note (users table): {e}')

# Create user_company_association table
try:
    cursor.execute('''
        CREATE TABLE user_company_association (
            user_id INTEGER NOT NULL,
            company_id INTEGER NOT NULL,
            PRIMARY KEY (user_id, company_id),
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (company_id) REFERENCES companies(id)
        )
    ''')
    print('Created user_company_association table')
except Exception as e:
    print(f'Note (user_company_association table): {e}')

# Add created_by_id to companies if it doesn't exist
try:
    cursor.execute('ALTER TABLE companies ADD COLUMN created_by_id INTEGER')
    print('Added created_by_id to companies')
except Exception as e:
    print(f'Note (companies.created_by_id): {e}')

conn.commit()
conn.close()
print('\nDatabase migration complete!')

