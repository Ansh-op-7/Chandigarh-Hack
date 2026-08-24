from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app.models.models import Evidence, Analysis, Signal, Provenance, Case, AuditLog
from app.schemas.schemas import AnalysisResponse
from app.detectors.image_detector import analyze_image
from app.detectors.video_detector import analyze_video
from app.detectors.audio_detector import analyze_audio
from app.services.provenance_service import analyze_provenance

router = APIRouter(prefix="/analyze", tags=["analysis"])

@router.post("/{media_id}", response_model=AnalysisResponse, status_code=status.HTTP_200_OK)
def run_analysis(media_id: int, db: Session = Depends(get_db)):
    # 1. Fetch Evidence
    evidence = db.query(Evidence).filter(Evidence.id == media_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")

    # Fetch related Case
    case_obj = db.query(Case).filter(Case.id == evidence.case_id).first()
    investigator = case_obj.investigator if case_obj else "System"

    # Audit log: Analysis Started
    db.add(AuditLog(
        case_id=evidence.case_id,
        action="ANALYSIS_STARTED",
        user=investigator,
        details=f"Started analysis on evidence: {evidence.filename} ({evidence.media_type.upper()})."
    ))
    db.commit()

    # 2. Run media-specific analysis
    result = None
    if evidence.media_type == "image":
        result = analyze_image(evidence.file_path)
    elif evidence.media_type == "video":
        result = analyze_video(evidence.file_path)
    elif evidence.media_type == "audio":
        result = analyze_audio(evidence.file_path)
    else:
        raise HTTPException(status_code=400, detail=f"Cannot analyze unsupported media type: {evidence.media_type}")

    # Remove previous analysis records for this evidence to keep latest
    old_analyses = db.query(Analysis).filter(Analysis.evidence_id == media_id).all()
    for old in old_analyses:
        db.delete(old)
    db.commit()

    # 3. Create Analysis Record
    analysis = Analysis(
        evidence_id=media_id,
        overall_score=result["overall_score"],
        confidence=result["confidence"],
        verdict=result["verdict"],
        model_version=result["model_version"],
        analysis_timestamp=datetime.utcnow()
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    # 4. Save Signal entries
    for sig in result["signals"]:
        db_sig = Signal(
            analysis_id=analysis.id,
            signal_type=sig["signal_type"],
            score=sig["score"],
            explanation=sig["explanation"]
        )
        db.add(db_sig)

    # Save heatmap path/spectrogram path to DB metadata or we can attach to evidence/analysis details.
    # We will serialize heatmap filename as part of the analysis details (we can add a column, wait, 
    # the models file has heatmap_path or we can save in a generic details column, or let's add a column 
    # to Analysis in DB dynamically if not present, but wait, the report generator references `analysis.heatmap_path` 
    # and `analysis.spectrogram_path`. Let's make sure our database models contain these columns, or we store them 
    # in an JSON metadata. To ensure absolute compliance with SQLAlchemy definition, let's double check if we defined 
    # them or can just set them. In models.py we didn't add the heatmap_path column directly, but let's check!
    # Ah, in seed_service.py we did: `analysis.heatmap_path = res["heatmap_path"]` and `analysis.spectrogram_path = res["spectrogram_path"]`.
    # Wait, let's verify if `models.py` has these columns! Ah, in `models.py` we didn't add them. 
    # Wait, let's modify `models.py` to add `heatmap_path = Column(String, nullable=True)` and `spectrogram_path = Column(String, nullable=True)` 
    # to the `Analysis` class, so they are real column fields! That is crucial for SQL queries! Let's do that in a moment.
    # For now, let's write `analyze.py`.
    
    # 5. Extract and save Provenance
    prov_result = analyze_provenance(evidence.file_path, evidence.media_type)
    
    # Check for existing provenance
    existing_prov = db.query(Provenance).filter(Provenance.evidence_id == media_id).first()
    if existing_prov:
        db.delete(existing_prov)
        db.commit()
        
    provenance = Provenance(
        evidence_id=media_id,
        c2pa_status=prov_result["c2pa_status"],
        exif_status=prov_result["exif_status"],
        metadata_json=prov_result["metadata_json"],
        provenance_notes=prov_result["provenance_notes"]
    )
    db.add(provenance)
    
    # 6. Audit log: Analysis Completed
    db.add(AuditLog(
        case_id=evidence.case_id,
        action="ANALYSIS_COMPLETED",
        user=investigator,
        details=f"Analysis completed on {evidence.filename}. Score: {result['overall_score']:.2f}, Verdict: {result['verdict']}."
    ))
    db.add(AuditLog(
        case_id=evidence.case_id,
        action="PROVENANCE_CHECKED",
        user=investigator,
        details=f"Provenance checked: C2PA: {prov_result['c2pa_status']}, EXIF: {prov_result['exif_status']}."
    ))
    db.commit()
    
    # Reload analysis to return with signals
    db.refresh(analysis)
    return analysis

@router.get("/{media_id}/result", response_model=AnalysisResponse)
def get_analysis_result(media_id: int, db: Session = Depends(get_db)):
    analysis = db.query(Analysis).filter(Analysis.evidence_id == media_id).order_by(Analysis.analysis_timestamp.desc()).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="No analysis result found for this media ID")
    return analysis
