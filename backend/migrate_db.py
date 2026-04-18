import sqlite3

conn = sqlite3.connect('finance.db')
cursor = conn.cursor()

# Add columns to bank_transactions
try:
    cursor.execute('ALTER TABLE bank_transactions ADD COLUMN company_name VARCHAR')
    print('Added company_name to bank_transactions')
except Exception as e:
    print(f'Note (bank_transactions.company_name): {e}')

try:
    cursor.execute('ALTER TABLE bank_transactions ADD COLUMN transaction_category_id INTEGER')
    print('Added transaction_category_id to bank_transactions')
except Exception as e:
    print(f'Note (bank_transactions.transaction_category_id): {e}')

# Add columns to bank_pending
try:
    cursor.execute('ALTER TABLE bank_pending ADD COLUMN company_name VARCHAR')
    print('Added company_name to bank_pending')
except Exception as e:
    print(f'Note (bank_pending.company_name): {e}')

try:
    cursor.execute('ALTER TABLE bank_pending ADD COLUMN transaction_category_id INTEGER')
    print('Added transaction_category_id to bank_pending')
except Exception as e:
    print(f'Note (bank_pending.transaction_category_id): {e}')

conn.commit()
conn.close()
print('\nDatabase migration complete!')

