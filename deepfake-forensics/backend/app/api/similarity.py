from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import Case, PropagationNode, Evidence
from app.schemas.schemas import SimilaritySearchRequest, SimilaritySearchResponse
from app.services.hash_service import calculate_similarity

router = APIRouter(prefix="/similarity", tags=["similarity"])

@router.post("/search", response_model=SimilaritySearchResponse)
def search_similarity(request: SimilaritySearchRequest, db: Session = Depends(get_db)):
    # 1. Fetch Case
    case_obj = db.query(Case).filter(Case.id == request.case_id).first()
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")

    target_hash = request.perceptual_hash
    max_score = 0.0
    matched = False
    matching_nodes = []

    # 2. Iterate through propagation nodes in the case to calculate similarities
    for node in case_obj.propagation_nodes:
        # Check if the node's URL or parameters can yield a simulated hash or if it's already logged.
        # Propagation nodes can represent re-uploads. For the demonstration, we compare the hashes.
        # Let's say we match the node's similarity_score if the hashes align or we simulate the check.
        # We can simulate matching with existing nodes. If the investigator submits a hash, we compare it
        # with the original evidence pHash.
        pass

    # 3. Iterate through evidence in the case to find the original media matching the search
    for ev in case_obj.evidence:
        if ev.perceptual_hash:
            sim = calculate_similarity(target_hash, ev.perceptual_hash)
            if sim > max_score:
                max_score = sim

    # Threshold for match
    if max_score > 0.85:
        matched = True
        # Fetch the nodes that represent propagation logs in this case
        matching_nodes = db.query(PropagationNode).filter(PropagationNode.case_id == request.case_id).all()

    return SimilaritySearchResponse(
        matched=matched,
        similarity_score=max_score,
        nodes=matching_nodes
    )
