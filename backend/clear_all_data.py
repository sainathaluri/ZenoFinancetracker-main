import sqlite3
from datetime import date

conn = sqlite3.connect('finance.db')
cursor = conn.cursor()

print("Clearing all transaction data and categories...")

try:
    # Delete all bank transactions
    cursor.execute('DELETE FROM bank_transactions')
    deleted_transactions = cursor.rowcount
    print(f"Deleted {deleted_transactions} bank transactions")
    
    # Delete all pending transactions
    cursor.execute('DELETE FROM bank_pending')
    deleted_pending = cursor.rowcount
    print(f"Deleted {deleted_pending} pending transactions")
    
    # Delete all transaction categories
    cursor.execute('DELETE FROM transaction_categories')
    deleted_categories = cursor.rowcount
    print(f"Deleted {deleted_categories} transaction categories")
    
    # Delete all modisoft data
    cursor.execute('DELETE FROM modisoft_data')
    deleted_modisoft = cursor.rowcount
    print(f"Deleted {deleted_modisoft} modisoft data records")
    
    # Commit changes
    conn.commit()
    print("\nAll transaction data and categories cleared successfully!")
    print("\nRemaining data:")
    print("  - Companies (kept)")
    print("  - Users (kept)")
    print("  - User-Company assignments (kept)")
    
except Exception as e:
    conn.rollback()
    print(f"\nError clearing data: {e}")
finally:
    conn.close()

