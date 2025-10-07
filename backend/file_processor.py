from io import BytesIO

from docx import Document
from PyPDF2 import PdfReader


def extract_text(contents, filename):
    filename = filename.lower()
    text = ""

    if filename.endswith(".txt"):
        text = contents.decode("utf-8")
    elif filename.endswith(".docx"):
        doc = Document(BytesIO(contents))
        text = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
    elif filename.endswith(".pdf"):
        reader = PdfReader(BytesIO(contents))
        text = "\n".join(
            page.extract_text() for page in reader.pages if page.extract_text()
        )
    else:
        raise ValueError("Unsupported file type. Upload .txt, .docx, or .pdf")

    if not text.strip():
        raise ValueError("No text extracted from file")

    return text

    return text
