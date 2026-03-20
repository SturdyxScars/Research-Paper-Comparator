import json
import re
import ollama
import pymupdf4llm
import time


def extract_headings(md_text):
    """
    Extract headings from markdown text, starting from Abstract/Introduction.

    Args:
        md_text: Markdown text content

    Returns:
        tuple: (processed_md_text, list of heading dictionaries)
    """
    markers = ['Abstract', 'ABSTRACT', 'INTRODUCTION', 'Introduction']
    for marker in markers:
        idx = md_text.find(marker)
        if idx != -1:
            md_text = md_text[max(0, idx - 4):]
            break

    pattern = re.compile(r"(?m)^(#{1,6})\s+(.+?)\s*$")
    matches = list(pattern.finditer(md_text))

    headings = []
    for i, m in enumerate(matches, start=1):
        level = len(m.group(1))
        text = re.sub(r"[*_`]", "", m.group(2)).strip()
        headings.append({
            "number": i,
            "text": text,
            "level": level,
            "start": m.start(),
            "end_of_heading_line": m.end(),
        })
    return md_text, headings


def add_parent_paths(headings):
    """
    Add parent path information to each heading.

    Args:
        headings: List of heading dictionaries

    Returns:
        list: Headings with parent_path added
    """
    stack = []
    for h in headings:
        while stack and stack[-1]["level"] >= h["level"]:
            stack.pop()
        h["parent_path"] = " > ".join(x["text"] for x in stack) if stack else ""
        stack.append(h)
    return headings


def extract_section_text(md_text, headings, selected_numbers):
    """
    Extract text for selected section numbers.

    Args:
        md_text: Full markdown text
        headings: List of heading dictionaries
        selected_numbers: List of heading numbers to extract

    Returns:
        str: Combined text of selected sections
    """
    sections = []

    for h in headings:
        if h["number"] not in selected_numbers:
            continue

        next_start = len(md_text)
        for nxt in headings:
            if nxt["number"] <= h["number"]:
                continue
            if nxt["level"] <= h["level"]:
                next_start = nxt["start"]
                break

        section_text = md_text[h["start"]:next_start].strip()
        sections.append(section_text)

    return "\n\n".join(sections)


def classify_methodology_headings(headings, model="gemma3"):
    """
    Use LLM to classify which headings are methodology-related.

    Args:
        headings: List of heading dictionaries with number, text, level, parent_path
        model: Ollama model name to use

    Returns:
        tuple: (list of selected heading numbers, classification response time)
    """
    payload = [
        {
            "number": h["number"],
            "text": h["text"],
            "level": h["level"],
            "parent_path": h["parent_path"]
        }
        for h in headings
    ]

    prompt = f"""
You are classifying research paper headings.

Task:
For each heading, decide whether it is methodology-related.

A heading is methodology-related if it describes:
- methodology
- methods
- approach
- system design
- model design
- experimental setup
- implementation
- pipeline
- procedure
- algorithm
- data collection
- feature engineering
- training

A heading is NOT methodology-related if it is:
- title
- author names
- affiliations
- abstract
- introduction
- literature review
- related work
- results
- discussion
- conclusion
- acknowledgment
- references

Use the heading text together with its level and parent_path.

Return STRICT JSON only in this format:
{{
  "classifications": [
    {{
      "number": 1,
      "label": "methodology"
    }}
  ]
}}

Headings:
{json.dumps(payload, indent=2, ensure_ascii=False)}
""".strip()

    start = time.time()
    resp = ollama.chat(
        model=model,
        messages=[{"role": "user", "content": prompt}]
    )["message"]["content"]
    end = time.time()

    resp = resp.strip()
    resp = re.sub(r"^```json\s*", "", resp)
    resp = re.sub(r"^```\s*", "", resp)
    resp = re.sub(r"\s*```$", "", resp)

    resp_json = json.loads(resp)

    selected_numbers = [
        item["number"]
        for item in resp_json.get("classifications", [])
        if item.get("label") == "methodology"
    ]

    return selected_numbers, end - start


def extract_methodology_from_pdf(pdf_path, model="llama3.2", verbose=False):
    """
    Extract methodology sections from a research paper PDF.

    Args:
        pdf_path: Path to PDF file
        model: Ollama model name for classification
        verbose: If True, print progress information

    Returns:
        dict: {
            'methodology_text': str,
            'selected_headings': list of int,
            'all_headings': list of dict,
            'classification_time': float
        }
    """
    # Convert PDF to markdown once so callers can reuse the parsed text.
    md_text = pymupdf4llm.to_markdown(pdf_path)

    # Extract and process headings
    md_text, headings = extract_headings(md_text)
    headings = add_parent_paths(headings)

    if headings:
        selected_numbers, classification_time = classify_methodology_headings(headings, model)
    else:
        selected_numbers, classification_time = [], 0.0

    # Extract methodology text
    methodology_text = extract_section_text(md_text, headings, selected_numbers)

    title_match = re.search(r"(?m)^#\s+(.+?)\s*$", md_text)
    paper_title = title_match.group(1).strip() if title_match else ""

    if verbose:
        print("Selected heading numbers:", selected_numbers)
        print(f"\nClassification time: {classification_time:.2f}s")

    return {
        'paper_title': paper_title,
        'markdown_text': md_text,
        'methodology_text': methodology_text,
        'selected_headings': selected_numbers,
        'all_headings': headings,
        'classification_time': classification_time
    }


# Example usage (can be removed or kept for testing)
if __name__ == "__main__":
    result = extract_methodology_from_pdf("./Heart_Rate_Variability-Based_Driver_Drowsiness_Detection_and_Its_Validation_With_EEG.pdf", verbose=True)
    print("\nFull methodology text:\n")
    print(result['methodology_text'])
