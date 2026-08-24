# SENTRY: AI Deepfake Forensics & Origin Tracing Platform

Sentry is a state-of-the-art investigator command center designed to verify digital media authenticity, parse embedded metadata provenance (C2PA/EXIF), trace network replication paths using Perceptual Hashing (dHash), and compile certified PDF forensic reports.

---

## 🚀 Quick Start (Docker Compose)

The easiest way to launch the entire platform, including the PostgreSQL database, FastAPI backend, and React client, is using Docker Compose:

```bash
# Clone the directory and navigate to the project root
cd deepfake-forensics

# Create the environment configuration from template
copy .env.example .env

# Spin up all containers in build mode
docker compose up --build
```
Once initialized:
- **Frontend Panel**: Accessible at [http://localhost](http://localhost) (or port 80).
- **Backend API Docs**: Accessible at [http://localhost:8000/docs](http://localhost:8000/docs).

---

## 🛠️ Local Development Setup (Manual Start)

If Docker is not running or not installed, you can start the frontend and backend manually. The backend will **automatically fall back to a local SQLite database file (`forensics.db`)** if PostgreSQL is unavailable.

### Prerequisites
- Node.js (v20+ recommended)
- Python (3.10 to 3.13 recommended)

### 1. Database Setup & Environment
Ensure you have copied the env configuration:
```bash
# In the root folder:
copy .env.example .env
```

### 2. Launching the Backend API
```bash
# Navigate to the backend folder
cd backend

# Create a virtual environment
py -m venv venv
# Activate virtual environment (Windows Powershell)
.\venv\Scripts\Activate.ps1

# Install requirements
pip install -r requirements.txt

# Start Uvicorn app server in reload mode
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
The API documentation will be available at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

### 3. Launching the React Frontend
```bash
# Open a new terminal session, navigate to the frontend folder
cd frontend

# Install client packages
npm install

# Start Vite React server
npm run dev
```
The client dashboard will be available at [http://localhost:5173](http://localhost:5173).

---

## 📊 Complete Demonstration Flow

To demonstrate the full capability of the platform:

1. **Activate Demo Mode**: 
   - Click the amber **LOAD DEMO CASE** button in the sidebar footer.
   - This sends an API seed request to the backend which:
     - Generates actual physical media files in `./uploads/` (`demo_video.mp4`, `demo_image.jpg`, `demo_audio.wav`).
     - Executes the cryptographic and perceptual hashing pipelines on the files.
     - Runs the detectors (ELA heatmap calculations, FFT audio spectrogram rendering).
     - Seeds case details, re-upload nodes, and a custody trail into the database.
   - Once seeded, you are automatically redirected to `[CASE-2026-DEMO]`.
2. **Review Video Diagnostics**:
   - In the Case page, click **INSPECT** on `demo_video.mp4`.
   - View the AI Verdict (92% Deepfake probability), and browse the **Visual Explanations** tab.
   - View the Recharts **Temporal Consistency Map** showing the frame-by-frame anomaly scores over time.
   - Scroll through the **Suspicious Frames Log** showing individual flagged frame details.
3. **Inspect Image Manipulation**:
   - Navigate back and click **INSPECT** on `demo_image.jpg`.
   - Go to the **Visual Explanations** tab.
   - Slide the **Opacity Slider** back and forth to overlay the computed **Error Level Analysis (ELA) heatmap** on the original image. Notice the high-contrast edits standing out!
4. **Inspect Voice Spectrograms**:
   - Inspect `demo_audio.wav`.
   - Go to the **Visual Explanations** tab to review the generated Short-Time Fourier Transform (STFT) spectrogram showing frequency energy curves.
5. **Manage Propagation Graphs**:
   - Scroll down to the **Propagation Network Map** representing platform timelines using **React Flow**.
   - Click **REGISTER SOURCE** in the upper right. Select a platform (e.g. TikTok), paste a mock URL, set a similarity score, and click **ADD NODE**.
   - Watch the React Flow network graph dynamically update with the new timeline connection!
6. **Download certified Forensic Report**:
   - Scroll to the top of the case details page and click **EXPORT FORENSIC REPORT (PDF)**.
   - A professionally-styled multi-page PDF generated via ReportLab compiles case details, ELA screenshots, tables, audit logs, and disclaimers, downloading instantly!

---

## 🏛️ System Architecture

### Modular AI Diagnostics Pipeline
Sentry uses a multi-modal analysis layer designed for drop-in deep learning model replacements.
```
  Media Upload
       ↓
  Cryptographic Hashing (SHA-256) & Perceptual Hashing (dHash)
       ↓
  Format Selector (Routing)
       ↓
  ┌───────────────────────────────────┼──────────────────────────────────┐
  ↓                                   ↓                                  ↓
IMAGE DETECTOR                     VIDEO DETECTOR                     AUDIO DETECTOR
- Save resaved copy (90% quality)   - Sample frames via OpenCV         - Read raw binary audio
- Perform ELA subtraction           - Run ELA on keyframes             - Calculate FFT/STFT bins
- Compute local noise variance      - Measure temporal variance        - Build power spectrogram PNG
- Gradient direction entropy        - Flag suspicious frame timestamps - Compute voice flux entropy
  └───────────────────────────────────┼──────────────────────────────────┘
       ↓
  Signal Aggregating & Weighted Threat Scoring
       ↓
  C2PA credentials check (Adobe JUMBF metadata scanner)
       ↓
  SQL Database Persistence (PostgreSQL / SQLite)
```

---

## 📋 API Document Reference

### Case Operations
- `POST /api/cases`: Create a new investigation case.
- `GET /api/cases`: List all active investigations.
- `GET /api/cases/{id}`: Fetch detailed case contents (evidence, propagation, etc.).
- `PATCH /api/cases/{id}`: Update case priority/status.

### Media Operations
- `POST /api/media/upload`: Upload an image, video, or audio file attached to a case ID.
- `GET /api/media/{id}`: Fetch details for single evidence item.
- `GET /api/media/{id}/download`: Download raw binary files.

### Analysis & Provenance
- `POST /api/analyze/{media_id}`: Execute automated forensics algorithms on the target evidence.
- `GET /api/analyze/{media_id}/result`: Fetch latest calculation results.
- `GET /api/provenance/{media_id}`: Fetch EXIF headers and C2PA credentials.

### Similarity & Propagation
- `POST /api/similarity/search`: Compare a pHash against case inventory using Hamming distance.
- `GET /api/propagation/{case_id}`: Fetch React Flow graph nodes.
- `POST /api/propagation/node`: Register a new propagation node instance.

### Reports & Audits
- `POST /api/reports/{case_id}`: Compile case information to PDF.
- `GET /api/reports/{case_id}/download`: Stream compiled PDF.
- `GET /api/audit/{case_id}`: Fetch case activity logs timeline.

---

## ⚠️ Known Limitations
1. **Model Weights**: Diagnostics use lightweight, non-deep-learning statistical indicators (ELA, FFT) to run instantly in CPU environments without heavy PyTorch model weights.
2. **Video Audio Channel separation**: Video and audio uploads are analyzed independently. Video files focus on frame compression/temporal variance, and audio files focus on vocal/spectral consistency.
