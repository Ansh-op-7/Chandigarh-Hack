import os
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import Case, AuditLog
from app.reports.report_generator import generate_forensic_report

router = APIRouter(prefix="/reports", tags=["reports"])

REPORTS_DIR = "./reports"
os.makedirs(REPORTS_DIR, exist_ok=True)

def build_case_report_data(case_id: int, db: Session) -> dict:
    """Compile database records into a single dictionary for report generation."""
    case_obj = db.query(Case).filter(Case.id == case_id).first()
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")
        
    case_data = {
        "case": {
            "case_number": case_obj.case_number,
            "title": case_obj.title,
            "description": case_obj.description,
            "priority": case_obj.priority,
            "status": case_obj.status,
            "investigator": case_obj.investigator,
        },
        "evidence": [],
        "propagation_nodes": [],
        "audit_logs": []
    }
    
    # Compile Evidence & Analyses
    for ev in case_obj.evidence:
        ev_info = {
            "filename": ev.filename,
            "media_type": ev.media_type,
            "file_path": ev.file_path,
            "sha256": ev.sha256,
            "perceptual_hash": ev.perceptual_hash,
            "file_size": ev.file_size,
            "created_at": ev.created_at,
            "analysis": {},
            "provenance": {}
        }
        
        # Latest Analysis
        if ev.analyses:
            latest_analysis = sorted(ev.analyses, key=lambda a: a.analysis_timestamp, reverse=True)[0]
            ev_info["analysis"] = {
                "overall_score": latest_analysis.overall_score,
                "confidence": latest_analysis.confidence,
                "verdict": latest_analysis.verdict,
                "model_version": latest_analysis.model_version,
                "heatmap_path": latest_analysis.heatmap_path,
                "spectrogram_path": latest_analysis.spectrogram_path,
                "signals": []
            }
            for sig in latest_analysis.signals:
                ev_info["analysis"]["signals"].append({
                    "signal_type": sig.signal_type,
                    "score": sig.score,
                    "explanation": sig.explanation
                })
                
        # Provenance
        if ev.provenance:
            ev_info["provenance"] = {
                "c2pa_status": ev.provenance.c2pa_status,
                "exif_status": ev.provenance.exif_status,
                "provenance_notes": ev.provenance.provenance_notes,
                "metadata_json": ev.provenance.metadata_json
            }
            
        case_data["evidence"].append(ev_info)
        
    # Compile Propagation
    for node in case_obj.propagation_nodes:
        case_data["propagation_nodes"].append({
            "platform": node.platform,
            "url": node.url,
            "timestamp": node.timestamp,
            "similarity_score": node.similarity_score,
            "source_type": node.source_type
        })
        
    # Compile Audit Logs
    for log in case_obj.audit_logs:
        case_data["audit_logs"].append({
            "action": log.action,
            "user": log.user,
            "timestamp": log.timestamp,
            "details": log.details
        })
        
    return case_data

@router.post("/{case_id}", status_code=status.HTTP_200_OK)
def trigger_report_generation(case_id: int, db: Session = Depends(get_db)):
    case_obj = db.query(Case).filter(Case.id == case_id).first()
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")
        
    case_data = build_case_report_data(case_id, db)
    output_filename = f"report_{case_obj.case_number}.pdf"
    output_path = os.path.join(REPORTS_DIR, output_filename)
    
    generate_forensic_report(case_data, output_path)
    
    # Audit log
    audit = AuditLog(
        case_id=case_id,
        action="REPORT_GENERATED",
        user=case_obj.investigator,
        details=f"Generated PDF forensic report: {output_filename}"
    )
    db.add(audit)
    db.commit()
    
    return {"message": "Report generated successfully", "filename": output_filename}

@router.get("/{case_id}/download")
def download_report(case_id: int, db: Session = Depends(get_db)):
    case_obj = db.query(Case).filter(Case.id == case_id).first()
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")
        
    output_filename = f"report_{case_obj.case_number}.pdf"
    output_path = os.path.join(REPORTS_DIR, output_filename)
    
    # Failsafe: Build report if not generated
    if not os.path.exists(output_path):
        case_data = build_case_report_data(case_id, db)
        generate_forensic_report(case_data, output_path)
        
        # Add audit log for failsafe generation
        audit = AuditLog(
            case_id=case_id,
            action="REPORT_GENERATED",
            user="System (On-Demand)",
            details=f"Generated PDF forensic report on download trigger: {output_filename}"
        )
        db.add(audit)
        db.commit()
        
    return FileResponse(
        path=output_path,
        filename=output_filename,
        media_type="application/pdf"
    )
