"""Render the editable final project report as a paginated PDF."""
from pathlib import Path

import mistune
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.platypus import PageBreak, SimpleDocTemplate, Spacer, TableStyle

from export_prd_pdf import decorate, list_flow, paragraph, table_flow

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs" / "FINAL-REPORT.md"
OUTPUT = ROOT / "docs" / "LeadPilot-AI-Final-Report.pdf"


def page_footer(canvas, doc):
    decorate(canvas, doc, label="LEADPILOT AI  /  FINAL PROJECT REPORT")


def main():
    blocks = mistune.create_markdown(renderer="ast", plugins=["table"])(SOURCE.read_text(encoding="utf-8"))
    story = []
    for block in blocks:
        kind = block["type"]
        if kind == "thematic_break":
            story.append(PageBreak())
        elif kind == "heading":
            level = block["attrs"]["level"]
            story.append(paragraph(block, {1: "title", 2: "h2"}.get(level, "h3")))
        elif kind == "paragraph":
            story.append(paragraph(block))
        elif kind == "list":
            story.append(list_flow(block))
        elif kind == "table":
            table = table_flow(block)
            table.setStyle(TableStyle([("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4)]))
            story.extend([Spacer(1, 2 * mm), table, Spacer(1, 4 * mm)])

    doc = SimpleDocTemplate(str(OUTPUT), pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm,
                            topMargin=20 * mm, bottomMargin=24 * mm,
                            title="LeadPilot AI - Final Project Report", author="Ali Haider (242753)")
    doc.build(story, onFirstPage=page_footer, onLaterPages=page_footer)
    print(OUTPUT)


if __name__ == "__main__":
    main()
