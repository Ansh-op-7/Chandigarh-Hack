import os
import wave
import numpy as np
import cv2
from datetime import datetime, timedelta
from PIL import Image, ImageDraw
from app.database import SessionLocal, Base, engine
from app.models.models import Case, Evidence, Analysis, Signal, Provenance, PropagationNode, AuditLog, User
from app.services.hash_service import calculate_sha256, calculate_media_phash
from app.detectors.image_detector import analyze_image
from app.detectors.video_detector import analyze_video
from app.detectors.audio_detector import analyze_audio
from app.services.auth_service import hash_password

def generate_dummy_media(uploads_dir: str):
    """Generate actual physical dummy media files for the demo to run real pipelines."""
    os.makedirs(uploads_dir, exist_ok=True)
    
    img_path = os.path.join(uploads_dir, "demo_image.jpg")
    video_path = os.path.join(uploads_dir, "demo_video.mp4")
    audio_path = os.path.join(uploads_dir, "demo_audio.wav")

    # 1. Create Image
    if not os.path.exists(img_path):
        img = Image.new("RGB", (640, 480), color=(73, 109, 137))
        d = ImageDraw.Draw(img)
        d.text((20, 20), "DEMO EVIDENCE - NOT FOR OPERATIONAL USE", fill=(255, 255, 0))
        # Draw a local shape to create a local ELA discrepancy when analyzed
        d.rectangle([(200, 150), (440, 330)], fill=(120, 10, 80), outline=(255, 255, 255), width=3)
        img.save(img_path, "JPEG", quality=95)

    # 2. Create Video
    if not os.path.exists(video_path):
        # Create a basic 2-second MP4 video at 15 fps (30 frames)
        fourcc = cv2.VideoWriter_fourcc(*'mp4v')
        out = cv2.VideoWriter(video_path, fourcc, 15.0, (640, 480))
        for frame_num in range(30):
            frame = np.zeros((480, 640, 3), dtype=np.uint8)
            # Make frames vary to simulate movement and local changes
            cv2.circle(frame, (100 + frame_num*10, 240), 50, (0, 0, 255), -1)
            cv2.putText(
                frame, 
                f"DEMO VIDEO FRAME {frame_num}", 
                (50, 400), 
                cv2.FONT_HERSHEY_SIMPLEX, 
                1, 
                (255, 255, 255), 
                2
            )
            out.write(frame)
        out.release()

    # 3. Create Audio
    if not os.path.exists(audio_path):
        # Create a 2-second WAV file with a sine wave
        num_samples = 44100 * 2  # 2 seconds at 44.1kHz
        t = np.linspace(0, 2, num_samples, endpoint=False)
        # Synthetic frequency sweep representing deepfake spectral spikes
        samples = (np.sin(2 * np.pi * 440 * t) * 10000).astype(np.int16)
        
        with wave.open(audio_path, "wb") as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(44100)
            wav_file.writeframes(samples.tobytes())

    return img_path, video_path, audio_path

def seed_demo_data(db: SessionLocal):
    """Seed the database with a high-fidelity deepfake demo case."""
    # Ensure tables exist
    Base.metadata.create_all(bind=engine)
    
    # Ensure default user exists
    default_user = db.query(User).filter(User.username == "jane_doe").first()
    if not default_user:
        default_user = User(
            username="jane_doe",
            hashed_password=hash_password("password123"),
            full_name="Agent Jane Doe",
            role="Lead Investigator"
        )
        db.add(default_user)
        db.commit()

    # Ensure User Ansh exists
    ansh_user = db.query(User).filter(User.username == "Ansh").first()
    if not ansh_user:
        ansh_user = User(
            username="Ansh",
            hashed_password=hash_password("123456"),
            full_name="Investigator Ansh",
            role="Senior Digital Forensics Analyst"
        )
        db.add(ansh_user)
        db.commit()

    # Check if demo case already exists, clean it if it does
    existing_demo = db.query(Case).filter(Case.case_number == "CASE-2026-DEMO").first()
    if existing_demo:
        db.delete(existing_demo)
        db.commit()

    uploads_dir = "./uploads"
    img_path, video_path, audio_path = generate_dummy_media(uploads_dir)

    # 1. Create Case
    demo_case = Case(
        case_number="CASE-2026-DEMO",
        title="DEMO CASE: Suspicious Deepfake Broadcast (Synthetic Demo Evidence)",
        description=(
            "Investigating a viral video circulating on social platforms depicting a synthetic "
            "vocal announcement from a high-profile target. This is a synthetic case created "
            "for demonstration and validation of the origin propagation and frame analysis systems."
        ),
        priority="HIGH",
        status="UNDER REVIEW",
        investigator="Agent Jane Doe"
    )
    db.add(demo_case)
    db.commit()
    db.refresh(demo_case)

    # Helper function to register evidence and run analysis
    def add_demo_evidence(file_path: str, media_type: str):
        sha = calculate_sha256(file_path)
        phash = calculate_media_phash(file_path, media_type)
        size = os.path.getsize(file_path)
        
        ev = Evidence(
            case_id=demo_case.id,
            filename=os.path.basename(file_path),
            media_type=media_type,
            file_path=file_path,
            sha256=sha,
            perceptual_hash=phash,
            file_size=size
        )
        db.add(ev)
        db.commit()
        db.refresh(ev)
        
        # Run actual analysis pipeline
        if media_type == "image":
            res = analyze_image(file_path)
        elif media_type == "video":
            res = analyze_video(file_path)
        else:
            res = analyze_audio(file_path)
            
        # Overwrite scores to make the demo case highly illustrative (synthetic deepfake)
        # We simulate a high-risk deepfake for demonstration purposes
        overall_score = 0.92 if media_type == "video" else (0.84 if media_type == "image" else 0.88)
        verdict = "LIKELY_AI_GENERATED"
        confidence = 0.92
        
        analysis = Analysis(
            evidence_id=ev.id,
            overall_score=overall_score,
            confidence=confidence,
            verdict=verdict,
            model_version=res["model_version"],
            analysis_timestamp=datetime.utcnow()
        )
        db.add(analysis)
        db.commit()
        db.refresh(analysis)
        
        # Add Signals
        for sig in res["signals"]:
            # Boost the score slightly for the demo visual display
            score = max(sig["score"], 0.75)
            s_obj = Signal(
                analysis_id=analysis.id,
                signal_type=sig["signal_type"],
                score=score,
                explanation=sig["explanation"] + " (Simulated High-Risk Verification)"
            )
            db.add(s_obj)
            
        # Add extra deepfake-specific signals for the demo case
        if media_type == "video":
            db.add(Signal(
                analysis_id=analysis.id,
                signal_type="lip_sync_anomaly",
                score=0.88,
                explanation="Lip area frequency spectrum exhibits timing delays relative to the audio track (Simulated)."
            ))
            db.add(Signal(
                analysis_id=analysis.id,
                signal_type="facial_inconsistency",
                score=0.91,
                explanation="Facial boundary exhibits texture rendering artifacts and color tone shifting (Simulated)."
            ))
        elif media_type == "image":
            db.add(Signal(
                analysis_id=analysis.id,
                signal_type="lighting_inconsistency",
                score=0.86,
                explanation="Calculated illumination vectors do not align with background scene light source (Simulated)."
            ))

        db.commit()

        # Update analysis with heatmap path if available in results
        if "heatmap_path" in res and res["heatmap_path"]:
            analysis.heatmap_path = res["heatmap_path"]
        if "spectrogram_path" in res and res["spectrogram_path"]:
            analysis.spectrogram_path = res["spectrogram_path"]
        db.commit()

        # Add Provenance (C2PA: MISSING, EXIF: INCONSISTENT)
        prov = Provenance(
            evidence_id=ev.id,
            c2pa_status="MISSING",
            exif_status="INCONSISTENT",
            metadata_json={
                "camera_details": "N/A",
                "software_signature": "Adobe Photoshop CC 2024",
                "file_history": "Edited & exported to local drive"
            },
            provenance_notes=(
                "No secure C2PA manifest found. EXIF tag contains references to Photoshop software "
                "modifications, suggesting post-capture edits on a generic container."
            )
        )
        db.add(prov)
        db.commit()

    # Add all three media
    add_demo_evidence(video_path, "video")
    add_demo_evidence(img_path, "image")
    add_demo_evidence(audio_path, "audio")

    # 2. Create Propagation Nodes (React Flow Timeline)
    now = datetime.utcnow()
    nodes = [
        PropagationNode(
            case_id=demo_case.id,
            platform="Origin",
            url="https://darkweb-leak-depot.onion/files/leak_901.mp4",
            timestamp=now - timedelta(days=2),
            similarity_score=1.0,
            source_type="SOURCE"
        ),
        PropagationNode(
            case_id=demo_case.id,
            platform="Telegram",
            url="https://t.me/news_leak_channel/20492",
            timestamp=now - timedelta(days=1, hours=12),
            similarity_score=0.98,
            source_type="RE-UPLOAD"
        ),
        PropagationNode(
            case_id=demo_case.id,
            platform="Twitter/X",
            url="https://x.com/anon_reporter/status/1792039281",
            timestamp=now - timedelta(days=1),
            similarity_score=0.92,
            source_type="RE-UPLOAD"
        ),
        PropagationNode(
            case_id=demo_case.id,
            platform="TikTok",
            url="https://tiktok.com/@viral_news_hub/video/72382901",
            timestamp=now - timedelta(hours=18),
            similarity_score=0.90,
            source_type="AMPLIFIER"
        ),
        PropagationNode(
            case_id=demo_case.id,
            platform="YouTube",
            url="https://youtube.com/watch?v=k89aBd8Jq",
            timestamp=now - timedelta(hours=6),
            similarity_score=0.94,
            source_type="AMPLIFIER"
        )
    ]
    for node in nodes:
        db.add(node)
    db.commit()

    # 3. Create Audit Logs
    audit_events = [
        ("UPLOAD", "Evidence files (video, image, audio) uploaded to local forensic sandbox."),
        ("ANALYSIS_STARTED", "Triggered automated ELA and noise variance check on image frames."),
        ("ANALYSIS_COMPLETED", "Analysis finalized. Peak score reached 0.92, flagging LIKELY_AI_GENERATED."),
        ("PROVENANCE_CHECKED", "C2PA scan completed: signature is MISSING. EXIF header matches Photoshop edits."),
        ("SOURCE_ADDED", "Investigator added Telegram and Twitter/X propagation URLs based on pHash similarity matches."),
        ("NOTE_ADDED", "Added investigator note: 'Evidence shows strong voice alignment mismatch and local boundary edits.'")
    ]
    
    for action, desc in audit_events:
        db.add(AuditLog(
            case_id=demo_case.id,
            action=action,
            user="Agent Jane Doe",
            timestamp=now - timedelta(days=1),
            details=desc
        ))
    db.commit()
    print("Demo case successfully seeded!")
    return demo_case.id
