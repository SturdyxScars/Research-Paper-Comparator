# Research Paper Methodology Comparator

This project analyzes research paper PDFs, extracts methodology sections using headings(contextual), structures the technical details, compares papers through a web interface, and generates research-gap analysis for follow-up investigation.

It is built as a local-first stack:

- `flask_api.py`: Flask backend for uploads, job tracking, analysis, and export
- `paper_similarity.py`: PDF-to-methodology extraction and structured comparison helpers
- `paper_frontend/`: React + Vite frontend for uploading papers and reviewing results
- `uploads/`, `results/`, `output/`: generated artifacts and processed outputs

## What It Does

- Upload multiple research paper PDFs
- Convert PDFs to markdown using `pymupdf4llm`
- Detect methodology-related headings with Ollama
- Extract the full methodology text for each paper
- Summarize structured fields such as:
  - dataset
  - model architecture
  - key techniques
  - training details
  - evaluation metrics
- Generate an AI-written comparison across papers
- Generate a research-gap and optimization survey from the comparison
- Export results as Markdown, JSON, or CSV

## Current Workflow

1. The frontend uploads PDFs to the Flask backend.
2. The backend stores files in `uploads/` and starts a background job.
3. Each PDF is parsed and methodology sections are identified from headings.
4. Ollama extracts structured methodology information from the selected text.
5. The backend generates comparison analysis and a research-gap survey when enough papers are available.
6. Results are stored in memory and written to `results/<job_id>.json`.
7. The frontend polls job status and renders comparison tables and full methodology text.

## Important Behavior

- You need at least `2` PDFs to start an analysis from the UI.
- The backend only generates the cross-paper comparison and research-gap survey when at least `4` papers are successfully processed.
- The research-gap survey focuses on unresolved gaps, optimization opportunities, promising combined approaches, complexity reduction, and next-step system recommendations.
- Maximum upload size is `50 MB` per file request.
- Accepted file type is `PDF` only.

## Research Gap Analysis

After the methodology comparison step, the backend can generate a separate research-gap and optimization survey.

This analysis is intended to identify:

- unresolved research gaps across the analyzed papers
- what could be improved for a more optimal solution
- combinations of methods that look promising
- opportunities to reduce computational complexity or cost
- practical recommendations for the next system design iteration

In the current implementation, this output is produced in the backend through `generate_research_gap_survey(...)` and saved with the job results.

## Tech Stack

### Backend

- Python
- Flask
- Flask-CORS
- Ollama
- `pymupdf4llm`
- `pandas`

### Frontend

- React
- Vite
- Tailwind CSS
- `lucide-react`

## Prerequisites

Install these before running the project:

- Python 3.10+
- Node.js 18+
- Ollama

You also need an Ollama model available locally. The current backend uses `llama3.2` for paper processing.

## Backend Setup

Create a virtual environment and install the Python dependencies used by the current Flask app.

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install flask flask-cors werkzeug ollama pymupdf4llm pandas pymupdf
```

Start the backend:

```powershell
python flask_api.py
```

The API runs on:

```text
http://localhost:5000
```

## Frontend Setup

From the frontend folder with the created react environment with vite:

```powershell
npm run dev
```

The frontend talks to:

```text
http://localhost:5000/api
```

## API Endpoints

### Health Check

```http
GET /api/health
```

Returns backend status and whether Ollama is reachable.

### Upload Papers

```http
POST /api/upload
```

Form field:

- `files`: one or more PDF files

### Job Status

```http
GET /api/jobs/<job_id>
```

Returns:

- job status
- progress percentage
- current paper being processed
- number of processed papers
- any per-paper errors

### Job Results

```http
GET /api/jobs/<job_id>/results
```

Returns the processed paper metadata, extracted methodology information, comparison text, and research-gap survey if generated.

### Export Results

```http
GET /api/jobs/<job_id>/export?format=markdown
GET /api/jobs/<job_id>/export?format=json
GET /api/jobs/<job_id>/export?format=csv
```

## Output Files

- `uploads/`: uploaded PDFs with job-prefixed filenames
- `results/*.json`: saved job results
- `results/*_export.md`: exported Markdown comparisons
- `output/`: extracted markdown, images, and methodology test outputs
- `paper_vectordb/`: local vector database artifacts from earlier comparison work

Saved result JSON files can include:

- extracted per-paper methodology data
- comparison analysis
- research-gap survey

## Example Use Case

This repository has been used to compare driver drowsiness detection papers by extracting:

- datasets used in each study
- model architecture and techniques
- training setup
- evaluation metrics
- methodology differences across papers
- unresolved gaps and potential improvements across the literature

## Notes

- Job state is stored in an in-memory `jobs` dictionary, so restarting the Flask server clears active job tracking.
- Completed job results are persisted to `results/`, but they are not automatically reloaded into memory on restart.

## Demo


https://github.com/user-attachments/assets/16204113-a767-4e22-b171-ba002c5d4da4


