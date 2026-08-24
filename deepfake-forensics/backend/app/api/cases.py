from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.database import get_db
from app.models.models import Case, AuditLog
from app.schemas.schemas import CaseCreate, CaseResponse, CaseUpdate

router = APIRouter(prefix="/cases", tags=["cases"])

@router.post("", response_model=CaseResponse, status_code=status.HTTP_201_CREATED)
def create_case(case_in: CaseCreate, db: Session = Depends(get_db)):
    # Generate Case Number
    # Format: CASE-YYYY-XXXX (where XXXX is incremented)
    year = datetime.utcnow().year
    count = db.query(Case).count()
    case_number = f"CASE-{year}-{str(count + 1).zfill(4)}"
    
    db_case = Case(
        case_number=case_number,
        title=case_in.title,
        description=case_in.description,
        priority=case_in.priority,
        status="OPEN",
        investigator=case_in.investigator
    )
    db.add(db_case)
    db.commit()
    db.refresh(db_case)
    
    # Audit log
    audit = AuditLog(
        case_id=db_case.id,
        action="CASE_CREATED",
        user=case_in.investigator,
        details=f"Created case {case_number} - {case_in.title}"
    )
    db.add(audit)
    db.commit()
    
    return db_case

@router.get("", response_model=List[CaseResponse])
def list_cases(db: Session = Depends(get_db)):
    return db.query(Case).order_by(Case.created_at.desc()).all()

@router.get("/{id}", response_model=CaseResponse)
def get_case(id: int, db: Session = Depends(get_db)):
    db_case = db.query(Case).filter(Case.id == id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Case not found")
    return db_case

@router.patch("/{id}", response_model=CaseResponse)
def update_case(id: int, case_in: CaseUpdate, db: Session = Depends(get_db)):
    db_case = db.query(Case).filter(Case.id == id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    update_data = case_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_case, field, value)
        
    db_case.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_case)
    
    # Audit log
    audit = AuditLog(
        case_id=db_case.id,
        action="CASE_UPDATED",
        user=case_in.investigator or "System",
        details=f"Updated fields: {', '.join(update_data.keys())}"
    )
    db.add(audit)
    db.commit()
    
    return db_case
