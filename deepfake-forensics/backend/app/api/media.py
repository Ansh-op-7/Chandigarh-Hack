import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import Case, Evidence, AuditLog
from app.schemas.schemas import EvidenceResponse
from app.services.hash_service import calculate_sha256, calculate_media_phash

router = APIRouter(prefix="/media", tags=["media"])

UPLOAD_DIR = "./uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# 50MB Upload Limit
MAX_FILE_SIZE = 50 * 1024 * 1024 

ALLOWED_EXTENSIONS = {
    # Images
    ".jpg", ".jpeg", ".png", ".webp",
    # Videos
    ".mp4", ".avi", ".mov", ".mkv",
    # Audio
    ".wav", ".mp3", ".aac", ".ogg"
}

def get_media_type_from_ext(ext: str) -> str:
    if ext in {".jpg", ".jpeg", ".png", ".webp"}:
        return "image"
    elif ext in {".mp4", ".avi", ".mov", ".mkv"}:
        return "video"
    elif ext in {".wav", ".mp3", ".aac", ".ogg"}:
        return "audio"
    return "unknown"

@router.post("/upload", response_model=EvidenceResponse, status_code=status.HTTP_201_CREATED)
async def upload_media(
    case_id: int = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    # 1. Verify Case exists
    db_case = db.query(Case).filter(Case.id == case_id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Case not found")

    # 2. Sanitize filename & extension
    filename = os.path.basename(file.filename)
    _, ext = os.path.splitext(filename.lower())
    
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400, 
            detail=f"Unsupported file format. Supported extensions: {', '.join(ALLOWED_EXTENSIONS)}"
        )
        
    media_type = get_media_type_from_ext(ext)
    
    # 3. Save file temporarily to calculate hash and size
    temp_file_path = os.path.join(UPLOAD_DIR, f"temp_{filename}")
    try:
        with open(temp_file_path, "wb") as buffer:
            size = 0
            while content := await file.read(1024 * 1024):  # Read in chunks of 1MB
                size += len(content)
                if size > MAX_FILE_SIZE:
                    raise HTTPException(status_code=413, detail="File exceeds maximum limit of 50MB")
                buffer.write(content)
    except Exception as e:
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(status_code=500, detail=f"Failed to write file: {str(e)}")

    # 4. Calculate SHA-256
    sha256_hash = calculate_sha256(temp_file_path)
    
    # Check if this exact file (same SHA256) is already uploaded to this case
    existing_evidence = db.query(Evidence).filter(
        Evidence.case_id == case_id, 
        Evidence.sha256 == sha256_hash
    ).first()
    
    if existing_evidence:
        os.remove(temp_file_path)
        return existing_evidence

    # Rename temp file to final storage path (named by hash to prevent clashes & path traversal)
    final_filename = f"{sha256_hash}{ext}"
    final_file_path = os.path.join(UPLOAD_DIR, final_filename)
    
    shutil.move(temp_file_path, final_file_path)

    # 5. Calculate Perceptual Hash
    phash = calculate_media_phash(final_file_path, media_type)

    # 6. Save to DB
    evidence = Evidence(
        case_id=case_id,
        filename=filename,
        media_type=media_type,
        file_path=final_file_path,
        sha256=sha256_hash,
        perceptual_hash=phash,
        file_size=size
    )
    db.add(evidence)
    db.commit()
    db.refresh(evidence)

    # Create audit log
    audit = AuditLog(
        case_id=case_id,
        action="UPLOAD",
        user=db_case.investigator,
        details=f"Uploaded evidence file: {filename} ({media_type.upper()}). SHA-256: {sha256_hash[:10]}..."
    )
    db.add(audit)
    db.commit()

    return evidence

@router.get("/{id}", response_model=EvidenceResponse)
def get_media(id: int, db: Session = Depends(get_db)):
    evidence = db.query(Evidence).filter(Evidence.id == id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
    return evidence

@router.get("/{id}/download")
def download_media(id: int, db: Session = Depends(get_db)):
    evidence = db.query(Evidence).filter(Evidence.id == id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
        
    if not os.path.exists(evidence.file_path):
        raise HTTPException(status_code=404, detail="Physical file not found on disk")
        
    return FileResponse(
        path=evidence.file_path, 
        filename=evidence.filename,
        media_type="application/octet-stream"
    )
