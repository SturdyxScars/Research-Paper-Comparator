from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename
import os
import uuid
import json
import ast
from pathlib import Path
import threading
from datetime import datetime
import ollama
import re
import pandas as pd
from paper_similarity import extract_methodology_from_pdf

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = 'uploads'
RESULTS_FOLDER = 'results'
ALLOWED_EXTENSIONS = {'pdf'}

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['RESULTS_FOLDER'] = RESULTS_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(RESULTS_FOLDER, exist_ok=True)

jobs = {}


class MethodologyComparator:
    def __init__(self, model_name="gemma3"):
        self.model = model_name
        self.papers = []

    @staticmethod
    def default_methodology_info():
        return {
            'dataset': {
                'name': 'Not specified',
                'size': 'Not specified',
                'source': 'Not specified'
            },
            'model': {
                'architecture': 'Not specified',
                'key_techniques': []
            },
            'training': {
                'optimizer': 'Not specified',
                'key_hyperparameters': []
            },
            'evaluation': {
                'metrics': [],
                'baselines': []
            }
        }

    @classmethod
    def normalize_methodology_info(cls, methodology_info):
        normalized = cls.default_methodology_info()
        if not isinstance(methodology_info, dict):
            return normalized

        for section, defaults in normalized.items():
            incoming = methodology_info.get(section, {})
            if not isinstance(incoming, dict):
                continue

            for key, default_value in defaults.items():
                value = incoming.get(key, default_value)
                if isinstance(default_value, list):
                    normalized[section][key] = value if isinstance(value, list) else []
                else:
                    normalized[section][key] = value if value not in [None, ""] else default_value

        return normalized

    @staticmethod
    def _extract_json_candidate(text):
        if not text:
            return ""

        cleaned = text.strip()
        cleaned = re.sub(r"^```json\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"^```\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)

        start = cleaned.find("{")
        if start == -1:
            return ""

        depth = 0
        in_string = False
        escaped = False

        for index in range(start, len(cleaned)):
            char = cleaned[index]

            if in_string:
                if escaped:
                    escaped = False
                elif char == "\\":
                    escaped = True
                elif char == '"':
                    in_string = False
                continue

            if char == '"':
                in_string = True
            elif char == "{":
                depth += 1
            elif char == "}":
                depth -= 1
                if depth == 0:
                    return cleaned[start:index + 1]

        return cleaned[start:]

    @classmethod
    def _parse_methodology_info_response(cls, response_text):
        json_candidate = cls._extract_json_candidate(response_text)
        if not json_candidate:
            raise ValueError("No JSON object found in model response")

        try:
            parsed = json.loads(json_candidate)
        except json.JSONDecodeError:
            # Some models return Python-style dicts or slightly malformed JSON.
            parsed = ast.literal_eval(json_candidate)

        return cls.normalize_methodology_info(parsed)

    @staticmethod
    def build_technical_brief(methodology_text):
        methodology_text = (methodology_text or "").strip()
        if not methodology_text:
            return ""

        lines = [line.strip() for line in methodology_text.splitlines() if line.strip()]
        if not lines:
            return ""

        summary_lines = []
        for line in lines:
            if len(summary_lines) >= 8:
                break
            if line.startswith("#"):
                continue
            summary_lines.append(line)

        brief = " ".join(summary_lines)
        return brief[:3000].strip()

    def extract_methodology_info(self, methodology_text, paper_title):
        prompt = f"""You are analyzing a research paper's methodology section.

Paper Title: {paper_title}

Methodology Section:
{methodology_text}

Extract the following information in JSON format:
{{
    "dataset": {{
        "name": "dataset name or 'Not specified'",
        "size": "dataset size or 'Not specified'",
        "source": "where data came from or 'Not specified'"
    }},
    "model": {{
        "architecture": "model architecture or approach",
        "key_techniques": ["technique 1", "technique 2", "..."]
    }},
    "training": {{
        "optimizer": "optimizer used or 'Not specified'",
        "key_hyperparameters": ["hyperparam 1", "hyperparam 2", "..."]
    }},
    "evaluation": {{
        "metrics": ["metric 1", "metric 2", "..."],
        "baselines": ["baseline 1", "baseline 2", "..."]
    }}
}}

Return ONLY valid JSON, no explanation or markdown formatting."""

        try:
            try:
                response = ollama.chat(
                    model=self.model,
                    messages=[{'role': 'user', 'content': prompt}],
                    format='json'
                )
            except TypeError:
                response = ollama.chat(
                    model=self.model,
                    messages=[{'role': 'user', 'content': prompt}]
                )

            response_text = response['message']['content'].strip()
            return self._parse_methodology_info_response(response_text)
        except Exception as e:
            print(f"Error extracting methodology info for {paper_title}: {e}")
            return self.default_methodology_info()

    def process_paper(self, pdf_path):
        print(f"Processing {pdf_path}...")
        try:
            methodology_result = extract_methodology_from_pdf(pdf_path, model=self.model)
        except Exception as exc:
            raise RuntimeError(f"methodology extraction failed for {pdf_path}: {exc}") from exc

        methodology_text = methodology_result.get('methodology_text', '').strip()

        if not methodology_text:
            print(f"Warning: No methodology section found in {pdf_path}")
            return None

        title = methodology_result.get('paper_title') or Path(pdf_path).stem

        methodology_info = self.extract_methodology_info(methodology_text, title)
        technical_brief = self.build_technical_brief(methodology_text)

        paper_data = {
            'title': title,
            'pdf_path': pdf_path,
            'methodology_raw': technical_brief,
            'methodology_full': methodology_text,
            'methodology_info': methodology_info,
            'selected_headings': methodology_result.get('selected_headings', [])
        }
        self.papers.append(paper_data)
        print(f"Processed: {title}")
        return paper_data

    def compare_methodologies(self):
        if len(self.papers) < 2:
            print("Need at least 2 papers to compare")
            return None

        papers_summary = []
        for i, paper in enumerate(self.papers, 1):
            info = self.normalize_methodology_info(paper.get('methodology_info'))
            papers_summary.append(f"""
Paper {i}: {paper['title']}
- Dataset: {info['dataset']['name']}
- Model: {info['model']['architecture']}
- Techniques: {', '.join(info['model']['key_techniques'][:3]) or 'Not specified'}
- Metrics: {', '.join(info['evaluation']['metrics'][:3]) or 'Not specified'}
""")

        prompt = f"""Compare the methodologies from these {len(self.papers)} research papers:

{chr(10).join(papers_summary)}

Provide a comparison focusing on:
1. Common approaches
2. Unique aspects
3. Strengths and limitations
4. Difference in the technical-execution
5. Which paper has the most rigorous methodology?

Be specific."""

        try:
            response = ollama.chat(
                model=self.model,
                messages=[{'role': 'user', 'content': prompt}]
            )
            return response['message']['content']
        except Exception as e:
            print(f"Error comparing methodologies: {e}")
            return None

    def generate_research_gap_survey(self, comparison_text):
        if not comparison_text:
            return None

        prompt = f"""You are analyzing a comparison of research paper methodologies.

Comparison Summary:
{comparison_text}

Write a research-gap and optimization survey in plain text covering:
1. Research gaps that remain unresolved
2. What could be improved for a more optimal solution
3. Which combinations of approaches seem promising
4. How complexity or computational cost could be reduced
5. Practical recommendations for a next-step system design

Be concrete, technical, and concise."""

        try:
            response = ollama.chat(
                model=self.model,
                messages=[{'role': 'user', 'content': prompt}]
            )
            return response['message']['content'].strip()
        except Exception as e:
            print(f"Error generating research gap survey: {e}")
            return None


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def process_papers_background(job_id, pdf_paths):
    try:
        jobs[job_id]['status'] = 'processing'
        jobs[job_id]['progress'] = 0
        jobs[job_id]['paper_errors'] = []

        comparator = MethodologyComparator(model_name="llama3.2")

        total_papers = len(pdf_paths)
        for i, pdf_path in enumerate(pdf_paths):
            jobs[job_id]['current_paper'] = Path(pdf_path).name
            try:
                paper_data = comparator.process_paper(pdf_path)
            except Exception as exc:
                error_message = str(exc)
                jobs[job_id]['paper_errors'].append({
                    'pdf_path': pdf_path,
                    'error': error_message
                })
                print(f"Error processing paper {pdf_path}: {error_message}")
                paper_data = None

            if paper_data:
                jobs[job_id]['papers'].append(paper_data)

            jobs[job_id]['progress'] = int((i + 1) / total_papers * 50)

        jobs[job_id]['status'] = 'comparing'
        jobs[job_id]['progress'] = 60

        if len(comparator.papers) >= 4:
            jobs[job_id]['comparison'] = comparator.compare_methodologies()
            jobs[job_id]['progress'] = 80
            jobs[job_id]['research_gap_survey'] = comparator.generate_research_gap_survey(
                jobs[job_id].get('comparison')
            )

        jobs[job_id]['progress'] = 100
        jobs[job_id]['status'] = 'completed'
        jobs[job_id]['completed_at'] = datetime.now().isoformat()

        result_file = os.path.join(app.config['RESULTS_FOLDER'], f'{job_id}.json')
        with open(result_file, 'w') as f:
            json.dump({
                'papers': jobs[job_id]['papers'],
                'paper_errors': jobs[job_id].get('paper_errors', []),
                'comparison': jobs[job_id].get('comparison'),
                'research_gap_survey': jobs[job_id].get('research_gap_survey'),
                'completed_at': jobs[job_id]['completed_at']
            }, f, indent=2)

    except Exception as e:
        jobs[job_id]['status'] = 'failed'
        jobs[job_id]['error'] = str(e)
        print(f"Error processing job {job_id}: {e}")


@app.route('/api/health', methods=['GET'])
def health_check():
    try:
        ollama.list()
        ollama_status = 'running'
    except Exception:
        ollama_status = 'not running'

    return jsonify({
        'status': 'healthy',
        'ollama': ollama_status,
        'timestamp': datetime.now().isoformat()
    })


@app.route('/api/upload', methods=['POST'])
def upload_papers():
    if 'files' not in request.files:
        return jsonify({'error': 'No files provided'}), 400

    files = request.files.getlist('files')

    if not files or all(f.filename == '' for f in files):
        return jsonify({'error': 'No files selected'}), 400

    job_id = str(uuid.uuid4())
    jobs[job_id] = {
        'id': job_id,
        'status': 'uploading',
        'progress': 0,
        'papers': [],
        'created_at': datetime.now().isoformat(),
        'current_paper': None
    }

    pdf_paths = []
    for file in files:
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            unique_filename = f"{job_id}_{filename}"
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
            file.save(filepath)
            pdf_paths.append(filepath)

    if not pdf_paths:
        return jsonify({'error': 'No valid PDF files uploaded'}), 400

    thread = threading.Thread(target=process_papers_background, args=(job_id, pdf_paths))
    thread.daemon = True
    thread.start()

    return jsonify({
        'job_id': job_id,
        'message': f'{len(pdf_paths)} papers uploaded successfully',
        'total_papers': len(pdf_paths)
    }), 202


@app.route('/api/jobs/<job_id>', methods=['GET'])
def get_job_status(job_id):
    if job_id not in jobs:
        return jsonify({'error': 'Job not found'}), 404

    job = jobs[job_id]

    return jsonify({
        'id': job['id'],
        'status': job['status'],
        'progress': job['progress'],
        'current_paper': job.get('current_paper'),
        'papers_processed': len(job['papers']),
        'paper_errors': job.get('paper_errors', []),
        'created_at': job['created_at'],
        'completed_at': job.get('completed_at'),
        'error': job.get('error')
    })


@app.route('/api/jobs/<job_id>/results', methods=['GET'])
def get_job_results(job_id):
    if job_id not in jobs:
        return jsonify({'error': 'Job not found'}), 404

    job = jobs[job_id]

    if job['status'] != 'completed':
        return jsonify({'error': 'Job not completed yet'}), 400

    return jsonify({
        'papers': job['papers'],
        'paper_errors': job.get('paper_errors', []),
        'comparison': job.get('comparison'),
        'research_gap_survey': job.get('research_gap_survey'),
        'completed_at': job['completed_at']
    })


@app.route('/api/jobs/<job_id>/export', methods=['GET'])
def export_results(job_id):
    if job_id not in jobs:
        return jsonify({'error': 'Job not found'}), 404

    job = jobs[job_id]

    if job['status'] != 'completed':
        return jsonify({'error': 'Job not completed yet'}), 400

    export_format = request.args.get('format', 'markdown')

    if export_format == 'markdown':
        content = "# Methodology Comparison\n\n"
        content += "## Papers Analyzed\n\n"

        for paper in job['papers']:
            info = MethodologyComparator.normalize_methodology_info(paper.get('methodology_info'))
            content += f"### {paper['title']}\n\n"
            content += f"- **Dataset**: {info['dataset']['name']}\n"
            content += f"- **Model**: {info['model']['architecture']}\n"
            content += f"- **Techniques**: {', '.join(info['model']['key_techniques']) or 'Not specified'}\n"
            content += f"- **Metrics**: {', '.join(info['evaluation']['metrics']) or 'Not specified'}\n\n"
            content += f"**Technical Brief**: {paper.get('methodology_raw', '')}\n\n"

        content += "## Comparison Analysis\n\n"
        content += job.get('comparison', '')

        export_path = os.path.join(app.config['RESULTS_FOLDER'], f'{job_id}_export.md')
        with open(export_path, 'w') as f:
            f.write(content)

        return send_file(export_path, as_attachment=True, download_name='comparison.md')

    if export_format == 'json':
        export_path = os.path.join(app.config['RESULTS_FOLDER'], f'{job_id}_export.json')
        with open(export_path, 'w') as f:
            json.dump({
                'papers': job['papers'],
                'comparison': job.get('comparison'),
                'research_gap_survey': job.get('research_gap_survey')
            }, f, indent=2)

        return send_file(export_path, as_attachment=True, download_name='comparison.json')

    if export_format == 'csv':
        rows = []
        for paper in job['papers']:
            info = MethodologyComparator.normalize_methodology_info(paper.get('methodology_info'))
            rows.append({
                'Title': paper['title'],
                'Dataset': info['dataset']['name'],
                'Dataset Size': info['dataset']['size'],
                'Model': info['model']['architecture'],
                'Techniques': ', '.join(info['model']['key_techniques']),
                'Metrics': ', '.join(info['evaluation']['metrics'])
            })

        df = pd.DataFrame(rows)
        export_path = os.path.join(app.config['RESULTS_FOLDER'], f'{job_id}_export.csv')
        df.to_csv(export_path, index=False)

        return send_file(export_path, as_attachment=True, download_name='comparison.csv')

    return jsonify({'error': 'Invalid format'}), 400


@app.route('/api/jobs', methods=['GET'])
def list_jobs():
    jobs_list = [
        {
            'id': job_id,
            'status': job['status'],
            'progress': job['progress'],
            'papers_count': len(job['papers']),
            'created_at': job['created_at']
        }
        for job_id, job in jobs.items()
    ]

    return jsonify({'jobs': jobs_list})


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
