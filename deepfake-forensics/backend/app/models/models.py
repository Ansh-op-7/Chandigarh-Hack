from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database import Base

class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True, index=True)
    case_number = Column(String, unique=True, index=True, nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(String, default="MEDIUM")  # LOW, MEDIUM, HIGH, CRITICAL
    status = Column(String, default="OPEN")  # OPEN, UNDER REVIEW, CONFIRMED, DISMISSED, CLOSED
    investigator = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    evidence = relationship("Evidence", back_populates="case", cascade="all, delete-orphan")
    propagation_nodes = relationship("PropagationNode", back_populates="case", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="case", cascade="all, delete-orphan")


class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id", ondelete="CASCADE"), nullable=False)
    filename = Column(String, nullable=False)
    media_type = Column(String, nullable=False)  # image, video, audio
    file_path = Column(String, nullable=False)
    sha256 = Column(String, unique=True, index=True, nullable=False)
    perceptual_hash = Column(String, nullable=True)
    file_size = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    case = relationship("Case", back_populates="evidence")
    analyses = relationship("Analysis", back_populates="evidence", cascade="all, delete-orphan")
    provenance = relationship("Provenance", uselist=False, back_populates="evidence", cascade="all, delete-orphan")


class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(Integer, primary_key=True, index=True)
    evidence_id = Column(Integer, ForeignKey("evidence.id", ondelete="CASCADE"), nullable=False)
    overall_score = Column(Float, nullable=False)  # AI-generated probability (0.0 to 1.0)
    confidence = Column(Float, nullable=False)     # Model confidence (0.0 to 1.0)
    verdict = Column(String, nullable=False)        # LIKELY_AUTHENTIC, LIKELY_AI_GENERATED, SUSPICIOUS, INCONCLUSIVE
    model_version = Column(String, nullable=False)
    heatmap_path = Column(String, nullable=True)
    spectrogram_path = Column(String, nullable=True)
    analysis_timestamp = Column(DateTime, default=datetime.utcnow)

    # Relationships
    evidence = relationship("Evidence", back_populates="analyses")
    signals = relationship("Signal", back_populates="analysis", cascade="all, delete-orphan")


class Signal(Base):
    __tablename__ = "signals"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(Integer, ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False)
    signal_type = Column(String, nullable=False)  # facial_inconsistency, lighting_inconsistency, compression_anomaly, temporal_variance, etc.
    score = Column(Float, nullable=False)         # Anomaly severity score (0.0 to 1.0)
    explanation = Column(Text, nullable=False)

    # Relationships
    analysis = relationship("Analysis", back_populates="signals")


class Provenance(Base):
    __tablename__ = "provenance"

    id = Column(Integer, primary_key=True, index=True)
    evidence_id = Column(Integer, ForeignKey("evidence.id", ondelete="CASCADE"), nullable=False)
    c2pa_status = Column(String, default="UNKNOWN")  # VALID, MISSING, INCONSISTENT, UNKNOWN
    exif_status = Column(String, default="UNKNOWN")  # VALID, MISSING, INCONSISTENT, UNKNOWN
    metadata_json = Column(JSON, default=dict)       # Extracted JSON metadata
    provenance_notes = Column(Text, nullable=True)

    # Relationships
    evidence = relationship("Evidence", back_populates="provenance")


class PropagationNode(Base):
    __tablename__ = "propagation_nodes"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id", ondelete="CASCADE"), nullable=False)
    platform = Column(String, nullable=False)        # Twitter/X, TikTok, YouTube, Reddit, Facebook, Telegram, etc.
    url = Column(String, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    similarity_score = Column(Float, default=1.0)    # Similarity with original (0.0 to 1.0)
    source_type = Column(String, default="RE-UPLOAD") # SOURCE, RE-UPLOAD, AMPLIFIER

    # Relationships
    case = relationship("Case", back_populates="propagation_nodes")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id", ondelete="CASCADE"), nullable=True)
    action = Column(String, nullable=False)          # UPLOAD, ANALYSIS_STARTED, etc.
    user = Column(String, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    details = Column(Text, nullable=True)

    # Relationships
    case = relationship("Case", back_populates="audit_logs")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(String, default="Investigator")
    created_at = Column(DateTime, default=datetime.utcnow)

