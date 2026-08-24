import os
import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

logger = logging.getLogger("deepfake_forensics.database")
logging.basicConfig(level=logging.INFO)

# Default to SQLite if POSTGRES_USER is not configured or connection fails
POSTGRES_USER = os.getenv("POSTGRES_USER", "postgres")
POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD", "postgres")
POSTGRES_DB = os.getenv("POSTGRES_DB", "forensics_db")
POSTGRES_HOST = os.getenv("POSTGRES_HOST", "localhost")
POSTGRES_PORT = os.getenv("POSTGRES_PORT", "5432")

# Construct URL
DATABASE_URL = os.getenv(
    "DATABASE_URL", 
    f"postgresql://{POSTGRES_USER}:{POSTGRES_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/{POSTGRES_DB}"
)

# Engine initialization with fallback
engine = None
SessionLocal = None

try:
    # Try PostgreSQL first if configured
    if "postgresql" in DATABASE_URL:
        logger.info(f"Attempting to connect to PostgreSQL: {POSTGRES_HOST}:{POSTGRES_PORT}")
        # Try to connect with a short timeout to fail fast if PG is not running
        engine = create_engine(
            DATABASE_URL, 
            pool_pre_ping=True, 
            connect_args={"connect_timeout": 3}
        )
        # Test the connection
        with engine.connect() as conn:
            logger.info("Successfully connected to PostgreSQL database.")
except Exception as e:
    logger.warning(f"PostgreSQL connection failed: {e}. Falling back to SQLite for local development.")
    engine = None

if engine is None:
    # Fallback to local SQLite - resolve absolute path relative to database.py
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    db_path = os.path.abspath(os.path.join(BASE_DIR, "..", "forensics.db"))
    SQLITE_URL = f"sqlite:///{db_path}"
    logger.info(f"Using SQLite database: {SQLITE_URL}")
    engine = create_engine(
        SQLITE_URL, 
        connect_args={"check_same_thread": False}
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
