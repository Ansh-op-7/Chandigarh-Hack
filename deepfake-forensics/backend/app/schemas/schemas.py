from pydantic import BaseModel
from datetime import datetime
from typing import List, Optional, Dict, Any

# Audit Log Schemas
class AuditLogResponse(BaseModel):
    id: int
    case_id: Optional[int]
    action: str
    user: str
    timestamp: datetime
    details: Optional[str]

    class Config:
        from_attributes = True

# Signal Schemas
class SignalCreate(BaseModel):
    signal_type: str
    score: float
    explanation: str

class SignalResponse(BaseModel):
    id: int
    analysis_id: int
    signal_type: str
    score: float
    explanation: str

    class Config:
        from_attributes = True

# Analysis Schemas
class AnalysisResponse(BaseModel):
    id: int
    evidence_id: int
    overall_score: float
    confidence: float
    verdict: str
    model_version: str
    heatmap_path: Optional[str] = None
    spectrogram_path: Optional[str] = None
    analysis_timestamp: datetime
    signals: List[SignalResponse] = []

    class Config:
        from_attributes = True

# Provenance Schemas
class ProvenanceResponse(BaseModel):
    id: int
    evidence_id: int
    c2pa_status: str
    exif_status: str
    metadata_json: Dict[str, Any]
    provenance_notes: Optional[str]

    class Config:
        from_attributes = True

# Evidence Schemas
class EvidenceResponse(BaseModel):
    id: int
    case_id: int
    filename: str
    media_type: str
    file_path: str
    sha256: str
    perceptual_hash: Optional[str]
    file_size: int
    created_at: datetime
    analyses: List[AnalysisResponse] = []
    provenance: Optional[ProvenanceResponse] = None

    class Config:
        from_attributes = True

# Propagation Node Schemas
class PropagationNodeCreate(BaseModel):
    case_id: int
    platform: str
    url: str
    timestamp: datetime = datetime.utcnow()
    similarity_score: float = 1.0
    source_type: str = "RE-UPLOAD"

class PropagationNodeResponse(BaseModel):
    id: int
    case_id: int
    platform: str
    url: str
    timestamp: datetime
    similarity_score: float
    source_type: str

    class Config:
        from_attributes = True

# Case Schemas
class CaseCreate(BaseModel):
    title: str
    description: Optional[str] = None
    priority: str = "MEDIUM"  # LOW, MEDIUM, HIGH, CRITICAL
    investigator: str

class CaseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None  # OPEN, UNDER REVIEW, CONFIRMED, DISMISSED, CLOSED
    investigator: Optional[str] = None

class CaseResponse(BaseModel):
    id: int
    case_number: str
    title: str
    description: Optional[str]
    priority: str
    status: str
    investigator: str
    created_at: datetime
    updated_at: datetime
    evidence: List[EvidenceResponse] = []
    propagation_nodes: List[PropagationNodeResponse] = []

    class Config:
        from_attributes = True

# Similarity Search
class SimilaritySearchRequest(BaseModel):
    case_id: int
    perceptual_hash: str

class SimilaritySearchResponse(BaseModel):
    matched: bool
    similarity_score: float
    nodes: List[PropagationNodeResponse] = []
