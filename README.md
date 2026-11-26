# Local Multimodal Agentic AI Platform for Enterprise Knowledge Automation

> My independently developed and implemented local multimodal agentic AI platform for enterprise knowledge automation.
> A self-hosted, air-gapped AI workbench for industrial and confidential document work.
> Nothing leaves the premises. Zero cloud calls. 100% local inference.

---

## Live Demo

- **Live Application:** [https://local-multimodal-agentic-ai.netlify.app/](https://local-multimodal-agentic-ai.netlify.app/)
- **Backend API:** [https://vajra-backend-moxl.onrender.com](https://vajra-backend-moxl.onrender.com)
- **API Documentation (Swagger):** [https://vajra-backend-moxl.onrender.com/docs](https://vajra-backend-moxl.onrender.com/docs)

## Deployment Architecture

| Component | Deployment |
|---|---|
| Frontend | React with Vite, hosted on Netlify |
| Backend | FastAPI, hosted on Render |
| API Communication | REST API |

```text
User → Netlify Hosted React Frontend → Render Hosted FastAPI Backend → AI Processing Components
```

The frontend is publicly hosted on Netlify, and the backend API is hosted on Render. The backend exposes API endpoints through FastAPI; use the Swagger documentation to explore the available endpoints. The API base URL does not serve a homepage at `/`.

## Deployment Notes

- The frontend source currently sets its API base URL to `http://127.0.0.1:8000` in `frontend/src/api.js`. Unless the deployed frontend is built with a different API URL, browser requests from the public site will target the visitor's own computer rather than the Render backend.
- The backend's model router defaults to Ollama at `http://localhost:11434`. No hosted inference service configuration was found, so cloud AI inference should not be assumed to work.
- OCR requires a Tesseract installation and executable path; this is not supplied by the frontend deployment.
- ChromaDB uses a local `PersistentClient` store. No Render persistent-disk configuration was found, so document-index persistence across restarts or redeployments is not established.
- The public cloud deployment is not air-gapped. Avoid uploading confidential data unless the hosting and data-retention configuration has been reviewed.

---

## Project Overview

This is my own implementation of a fully local, air-gapped AI platform for enterprise knowledge automation. It supports confidential document work (inspection reports, engineering drawings, internal code, SOPs) using open-weight models running entirely on your own hardware.

**Key capabilities:**
- **Scenario A:** Upload a scanned inspection report → OCR extracts text → AI agent drafts an approval note → Download as `.docx`
- **Scenario B:** Type a coding request → Coding model generates a Python script → Executed securely in a sandbox → Verified output + logs shown
- **Scenario C:** Upload a photo or engineering drawing → Vision model extracts and summarizes key findings

---

## Hardware Requirements

| Component | Minimum | Used in My Setup |
|---|---|---|
| GPU | NVIDIA GPU 4GB VRAM | RTX 3050 4GB |
| RAM | 12GB | 16GB |
| Storage | 20GB free | For model weights + ChromaDB |
| OS | Windows 10/11 or Linux | Windows 11 |

> Only **one** quantized model occupies VRAM at a time. The Model Router swaps them via Ollama on demand.

---

## Project Screenshots

The repository does not currently include screenshots of the working application interface. Add real project screenshots in this section when available:

- **Main interface:** <img width="1600" height="754" alt="WhatsApp Image 2026-11-26 at 5 50 09 PM" src="https://github.com/user-attachments/assets/27cc5485-36a6-4515-a4e8-bbdcbc331f13" />

- **Document workflow:** <img width="1600" height="761" alt="WhatsApp Image 2026-11-26 at 5 55 29 PM" src="https://github.com/user-attachments/assets/347d8536-1b43-47e1-902a-217d3a0266ac" />

---

## Models Used

| Task | Model | Size | Quantization |
|---|---|---|---|
| Reasoning / Drafting | `qwen2.5:3b` | 3B | Q4_K_M |
| Coding | `qwen2.5-coder:1.5b` | 1.5B | Q4_K_M |
| Vision / Multimodal | `moondream:latest` | 1.6B | int4 |
| Embeddings (RAG) | `nomic-embed-text:latest` | 22M | CPU |
| OCR | Tesseract | N/A | CPU only |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Inference Runtime | Ollama |
| Backend API | FastAPI + uvicorn |
| Frontend | React + Vite |
| PDF Parsing | PyMuPDF (fitz) |
| OCR | pytesseract + Tesseract |
| Vision | moondream via Ollama |
| Vector DB | ChromaDB (local, persistent) |
| Embeddings | sentence-transformers |
| Document Generation | python-docx, openpyxl, python-pptx |
| Agent Orchestrator | Custom Python state machine (Plan→Act→Observe→Retry) |
| Code Sandbox | subprocess + timeout |
| Network Monitor | psutil |
| Package Manager | uv |
| Python Version | 3.11.x |

---

## Prerequisites — Install These First

### 1. Install `uv` (Fast Python package manager)
```powershell
# Windows (PowerShell)
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

### 2. Install Ollama
Download and install from: https://ollama.com/download

### 3. Install Tesseract OCR
Download the Windows installer from:
https://github.com/UB-Mannheim/tesseract/wiki

> **Important:** After installing, add Tesseract to your system PATH or note the install path (usually `C:\Program Files\Tesseract-OCR\`). You will need it in `.env`.

---

## Setup — Step by Step

### Step 1: Clone the Repository
```powershell
git clone https://github.com/<your-username>/Local-Multimodal-Agentic-AI-for-Enterprise-Knowledge-Automation.git
cd Local-Multimodal-Agentic-AI-for-Enterprise-Knowledge-Automation
```

### Step 2: Create a Virtual Environment using `uv`
```powershell
uv venv
```
This creates a `.venv/` folder in your project.

### Step 3: Activate the Virtual Environment
```powershell
# Windows (PowerShell)
.\.venv\Scripts\activate
```
You should see `(.venv)` appear in your terminal prompt.

### Step 4: Install All Dependencies
```powershell
uv pip install -r requirements.txt
```

### Step 5: Pull All Required Models via Ollama
Run these commands **before** starting the server. They download model weights to your local machine.
```powershell
ollama pull qwen2.5:3b
ollama pull qwen2.5-coder:1.5b
ollama pull moondream:latest
ollama pull nomic-embed-text:latest
```
> This may take 10–30 minutes depending on your internet speed. Do this once, models are cached locally.

### Step 6: Create Your `.env` File
Copy the example file and fill in your paths:
```powershell
copy .env.example .env
```
Edit `.env`:
```env
TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
OLLAMA_BASE_URL=http://localhost:11434
CHROMA_DB_PATH=knowledge_base/chroma_db
```

### Step 7: Verify Everything Works
```powershell
python -m tests.test_m1_m4
```
All tests should pass with `Ready` from the Ollama model.

---

## Running the Application

### Start the Backend API
```powershell
python -m backend.main
```
API will be available at: `http://localhost:8000`
Interactive API docs at: `http://localhost:8000/docs`

### Start the Frontend (React + Vite)
In a separate terminal:
```powershell
cd frontend
npm install
npm run dev
```
UI will open at: `http://localhost:5173`

### Start the Network Monitor (Air-Gap Proof)
In a separate terminal:
```powershell
python -m network_monitor.monitor
```

---

## How to Add a New Model to the Router

You do **not** need to change any Python code. Simply:

1. Pull the model via Ollama:
   ```powershell
   ollama pull <new-model-name>
   ```
2. Add it to `models/router_config.yaml`:
   ```yaml
   models:
     my_new_task:
       name: "new-model-name:tag"
       type: "chat"
       description: "What this model is good at."
   ```
3. Restart the backend. The router will automatically pick it up.

---

## Project Structure

```
project/
├── backend/         # FastAPI API + Task Router + Schemas
├── models/          # router_config.yaml — model registry
├── agents/          # Agent Orchestrator state machine
├── tools/           # File, Calculator, Sandbox tools
├── preprocessing/   # PDF parsing via PyMuPDF
├── ocr/             # Tesseract OCR engine
├── vision/          # moondream vision wrapper
├── knowledge_base/  # ChromaDB + embeddings for RAG
├── document_generation/ # Word/Excel/PPT generators
├── frontend/        # React + Vite UI
├── network_monitor/ # psutil air-gap proof
├── tests/           # Module unit tests
├── data/            # Synthetic sample files for testing
├── docs/            # Architecture diagrams
└── requirements.txt # All Python dependencies
```

---

## Proving Air-Gap (Sovereignty)

To prove no data leaves the premises during a demo:

1. **Physically disable Wi-Fi and Ethernet** on the demo machine.
2. Start the network monitor:
   ```powershell
   python -m network_monitor.monitor
   ```
3. Run a complete scenario through the UI.
4. Show the monitor output — bytes sent/received over external interfaces will remain **zero**.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `ModuleNotFoundError: No module named 'pydantic'` | Make sure your venv is activated: `.\.venv\Scripts\activate` |
| `ollama: connection refused` | Start Ollama first: open the Ollama app or run `ollama serve` |
| `TesseractNotFoundError` | Set the correct path in `.env`: `TESSERACT_CMD=C:\...\tesseract.exe` |
| Model responds slowly | Normal for 3B models on CPU fallback. Ensure Ollama is using GPU (check `ollama ps`) |

