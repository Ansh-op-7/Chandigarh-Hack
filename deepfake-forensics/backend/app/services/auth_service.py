import os
import hashlib
import secrets
from datetime import datetime, timedelta
import jwt

JWT_SECRET = os.getenv("JWT_SECRET", "sentry-forensics-secret-key-super-secure-2026")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

def hash_password(password: str) -> str:
    """Hash password using pure-Python PBKDF2 with SHA-256 and a random salt."""
    salt = secrets.token_hex(16)
    # Perform 100,000 iterations of PBKDF2
    pwd_bytes = password.encode('utf-8')
    salt_bytes = salt.encode('utf-8')
    key = hashlib.pbkdf2_hmac('sha256', pwd_bytes, salt_bytes, 100000)
    return f"{salt}:{key.hex()}"

def verify_password(password: str, hashed_password: str) -> bool:
    """Verify standard password against PBKDF2 hash split."""
    try:
        if ":" not in hashed_password:
            return False
        salt, key_hex = hashed_password.split(":")
        pwd_bytes = password.encode('utf-8')
        salt_bytes = salt.encode('utf-8')
        new_key = hashlib.pbkdf2_hmac('sha256', pwd_bytes, salt_bytes, 100000)
        return secrets.compare_digest(new_key.hex(), key_hex)
    except Exception:
        return False

def create_access_token(data: dict) -> str:
    """Generate signed JWT token containing claims and expiration details."""
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> dict | None:
    """Decode and validate a JWT access token."""
    try:
        decoded = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return decoded
    except jwt.PyJWTError:
        return None
