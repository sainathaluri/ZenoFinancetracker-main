import sqlite3
from datetime import date

conn = sqlite3.connect('finance.db')
cursor = conn.cursor()

# Create companies table
try:
    cursor.execute('''
        CREATE TABLE companies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name VARCHAR UNIQUE NOT NULL,
            description VARCHAR,
            created_at DATE
        )
    ''')
    print('Created companies table')
except Exception as e:
    print(f'Note (companies table): {e}')

# Add company_id to bank_transactions
try:
    cursor.execute('ALTER TABLE bank_transactions ADD COLUMN company_id INTEGER')
    print('Added company_id to bank_transactions')
except Exception as e:
    print(f'Note (bank_transactions.company_id): {e}')

# Add company_id to bank_pending
try:
    cursor.execute('ALTER TABLE bank_pending ADD COLUMN company_id INTEGER')
    print('Added company_id to bank_pending')
except Exception as e:
    print(f'Note (bank_pending.company_id): {e}')

# Add company_id to transaction_categories
try:
    cursor.execute('ALTER TABLE transaction_categories ADD COLUMN company_id INTEGER')
    print('Added company_id to transaction_categories')
except Exception as e:
    print(f'Note (transaction_categories.company_id): {e}')

conn.commit()
conn.close()
print('\nDatabase migration complete!')

