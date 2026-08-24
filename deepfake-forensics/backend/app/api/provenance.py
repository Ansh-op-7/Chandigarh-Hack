from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import Provenance, Evidence
from app.schemas.schemas import ProvenanceResponse
from app.services.provenance_service import analyze_provenance

router = APIRouter(prefix="/provenance", tags=["provenance"])

@router.get("/{media_id}", response_model=ProvenanceResponse)
def get_provenance_by_media(media_id: int, db: Session = Depends(get_db)):
    provenance = db.query(Provenance).filter(Provenance.evidence_id == media_id).first()
    
    if not provenance:
        # If not analysed yet, run it on-demand
        evidence = db.query(Evidence).filter(Evidence.id == media_id).first()
        if not evidence:
            raise HTTPException(status_code=404, detail="Evidence not found")
            
        res = analyze_provenance(evidence.file_path, evidence.media_type)
        provenance = Provenance(
            evidence_id=media_id,
            c2pa_status=res["c2pa_status"],
            exif_status=res["exif_status"],
            metadata_json=res["metadata_json"],
            provenance_notes=res["provenance_notes"]
        )
        db.add(provenance)
        db.commit()
        db.refresh(provenance)
        
    return provenance
