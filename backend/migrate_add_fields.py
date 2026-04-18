"""
Migration script to add check_ref and bank_category fields to bank_pending table
"""
import sqlite3
from pathlib import Path

def migrate():
    db_path = Path(__file__).parent / "finance.db"
    
    if not db_path.exists():
        print("Database file not found. Please run the main application first.")
        return
    
    conn = sqlite3.connect(str(db_path))
    cursor = conn.cursor()
    
    try:
        # Check if columns already exist
        cursor.execute("PRAGMA table_info(bank_pending)")
        columns = [row[1] for row in cursor.fetchall()]
        
        if 'check_ref' not in columns:
            print("Adding check_ref column...")
            cursor.execute("ALTER TABLE bank_pending ADD COLUMN check_ref TEXT")
            print("Added check_ref column")
        else:
            print("check_ref column already exists")
        
        if 'bank_category' not in columns:
            print("Adding bank_category column...")
            cursor.execute("ALTER TABLE bank_pending ADD COLUMN bank_category TEXT")
            print("Added bank_category column")
        else:
            print("bank_category column already exists")
        
        conn.commit()
        print("\nMigration completed successfully!")
        
    except Exception as e:
        conn.rollback()
        print(f"Error during migration: {e}")
        raise
    finally:
        conn.close()

if __name__ == "__main__":
    migrate()

