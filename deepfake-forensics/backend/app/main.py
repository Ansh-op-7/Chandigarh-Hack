import os
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from app.database import engine, Base, get_db
from app.models import models
from app.api import cases, media, analyze, provenance, similarity, propagation, reports, audit, auth
from app.services.seed_service import seed_demo_data

# Initialize DB Tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Deepfake Forensics & Origin Tracing API",
    description="Backend analysis orchestrator and database schema provider for digital media forensics.",
    version="1.0.0"
)

# CORS Policy configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For MVP local development ease, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure uploads folder exists and mount it to serve static files (thumbnails, spectrograms, heatmaps)
UPLOAD_DIR = "./uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Mount API Routers
app.include_router(auth.router, prefix="/api")
app.include_router(cases.router, prefix="/api")
app.include_router(media.router, prefix="/api")
app.include_router(analyze.router, prefix="/api")
app.include_router(provenance.router, prefix="/api")
app.include_router(similarity.router, prefix="/api")
app.include_router(propagation.router, prefix="/api")
app.include_router(reports.router, prefix="/api")
app.include_router(audit.router, prefix="/api")

# Server status health check
@app.get("/health")
def health_check():
    return {"status": "healthy", "database": engine.name, "timestamp": os.popen("date /t").read().strip()}

# Endpoint to trigger Demo Data Seeding
@app.post("/api/demo/seed", status_code=status.HTTP_200_OK)
def trigger_demo_seed(db: Session = Depends(get_db)):
    try:
        case_id = seed_demo_data(db)
        return {
            "status": "success",
            "message": "Demo database successfully seeded.",
            "case_id": case_id
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Seeding failed: {str(e)}"
        )
