import sys
import os

# Add backend root to search path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, Base, engine
from app.models.models import User

try:
    db = SessionLocal()
    users = db.query(User).all()
    print(f"[DB_CHECK] Total users in database: {len(users)}")
    for user in users:
        print(f" - User: '{user.username}', Name: '{user.full_name}', Hash: '{user.hashed_password}'")
    db.close()
except Exception as e:
    print(f"[DB_CHECK] Error reading users table: {e}")
