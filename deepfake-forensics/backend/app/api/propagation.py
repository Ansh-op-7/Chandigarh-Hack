from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.models import Case, PropagationNode, AuditLog
from app.schemas.schemas import PropagationNodeCreate, PropagationNodeResponse

router = APIRouter(prefix="/propagation", tags=["propagation"])

@router.get("/{case_id}", response_model=List[PropagationNodeResponse])
def get_propagation_nodes(case_id: int, db: Session = Depends(get_db)):
    case_obj = db.query(Case).filter(Case.id == case_id).first()
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")
    return case_obj.propagation_nodes

@router.post("/node", response_model=PropagationNodeResponse, status_code=status.HTTP_201_CREATED)
def add_propagation_node(node_in: PropagationNodeCreate, db: Session = Depends(get_db)):
    # 1. Verify Case
    case_obj = db.query(Case).filter(Case.id == node_in.case_id).first()
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")
        
    db_node = PropagationNode(
        case_id=node_in.case_id,
        platform=node_in.platform,
        url=node_in.url,
        timestamp=node_in.timestamp,
        similarity_score=node_in.similarity_score,
        source_type=node_in.source_type
    )
    db.add(db_node)
    db.commit()
    db.refresh(db_node)
    
    # Audit log
    audit = AuditLog(
        case_id=node_in.case_id,
        action="SOURCE_ADDED",
        user=case_obj.investigator,
        details=f"Added source node: {node_in.platform} ({node_in.source_type}). URL: {node_in.url}"
    )
    db.add(audit)
    db.commit()
    
    return db_node
