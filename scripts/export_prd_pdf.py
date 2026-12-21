"""Export docs/PRD.md to a paginated, branded PDF."""

from __future__ import annotations

import html
import re
from pathlib import Path

import mistune
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import KeepTogether, ListFlowable, ListItem, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs" / "PRD.md"
OUTPUT = ROOT / "output" / "pdf" / "LeadPilot-AI-PRD.pdf"

font_path = Path("C:/Windows/Fonts")
pdfmetrics.registerFont(TTFont("Segoe", str(font_path / "segoeui.ttf")))
pdfmetrics.registerFont(TTFont("SegoeBold", str(font_path / "segoeuib.ttf")))
pdfmetrics.registerFontFamily("Segoe", normal="Segoe", bold="SegoeBold")

INK = colors.HexColor("#21191e")
MUTED = colors.HexColor("#655d62")
BURGUNDY = colors.HexColor("#8b304c")
PALE = colors.HexColor("#f6edf1")
LINE = colors.HexColor("#e0d4da")

styles = {
    "title": ParagraphStyle("Title", fontName="SegoeBold", fontSize=24, leading=28, textColor=INK, spaceAfter=10),
    "h2": ParagraphStyle("H2", fontName="SegoeBold", fontSize=14, leading=19, textColor=BURGUNDY, spaceBefore=15, spaceAfter=7, keepWithNext=True),
    "h3": ParagraphStyle("H3", fontName="SegoeBold", fontSize=11, leading=15, textColor=INK, spaceBefore=10, spaceAfter=5, keepWithNext=True),
    "body": ParagraphStyle("Body", fontName="Segoe", fontSize=9.4, leading=14.2, textColor=INK, spaceAfter=8, allowWidows=0, allowOrphans=0),
    "small": ParagraphStyle("Small", fontName="Segoe", fontSize=8.0, leading=11.2, textColor=INK),
    "tableHead": ParagraphStyle("TableHead", fontName="SegoeBold", fontSize=8.0, leading=10.4, textColor=colors.white),
}


def clean(value: str) -> str:
    return (value.replace("—", " - ").replace("–", "-").replace("→", " to ")
            .replace("’", "'").replace("“", '"').replace("”", '"'))


def inline(nodes: list[dict]) -> str:
    parts: list[str] = []
    for node in nodes:
        kind = node["type"]
        if kind == "text":
            parts.append(html.escape(clean(node.get("raw", ""))))
        elif kind == "strong":
            parts.append(f"<b>{inline(node.get('children', []))}</b>")
        elif kind == "emphasis":
            parts.append(f"<i>{inline(node.get('children', []))}</i>")
        elif kind == "codespan":
            parts.append(f"<font color='#8b304c'>{html.escape(clean(node.get('raw', '')))}</font>")
        elif kind == "link":
            url = html.escape(node.get("attrs", {}).get("url", ""), quote=True)
            parts.append(f"<link href='{url}' color='#8b304c'>{inline(node.get('children', []))}</link>")
        elif kind in ("softbreak", "linebreak"):
            parts.append(" ")
        elif "children" in node:
            parts.append(inline(node["children"]))
    return "".join(parts)


def paragraph(node: dict, style: str = "body") -> Paragraph:
    return Paragraph(inline(node.get("children", [])), styles[style])


def list_flow(node: dict) -> ListFlowable:
    ordered = node.get("attrs", {}).get("ordered", False)
    items = []
    for item in node.get("children", []):
        blocks = []
        for child in item.get("children", []):
            if child["type"] in ("block_text", "paragraph"):
                blocks.append(paragraph(child))
            elif child["type"] == "list":
                blocks.append(list_flow(child))
        items.append(ListItem(blocks or [Paragraph("", styles["body"])], leftIndent=5*mm))
    return ListFlowable(items, bulletType="1" if ordered else "bullet", start="1" if ordered else None,
                        leftIndent=8*mm, bulletFontName="Segoe", bulletFontSize=8, spaceAfter=8)


def table_flow(node: dict) -> Table:
    head = node["children"][0]
    body = node["children"][1]
    rows = []
    rows.append([Paragraph(inline(cell.get("children", [])), styles["tableHead"]) for cell in head.get("children", [])])
    for row in body.get("children", []):
        rows.append([Paragraph(inline(cell.get("children", [])), styles["small"]) for cell in row.get("children", [])])
    count = len(rows[0])
    available = A4[0] - 40*mm
    widths = {2: [available*.24, available*.76], 3: [available*.24, available*.39, available*.37], 4: [available*.17, available*.40, available*.29, available*.14]}.get(count, [available/count]*count)
    table = Table(rows, colWidths=widths, repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BURGUNDY),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, PALE]),
        ("GRID", (0, 0), (-1, -1), .35, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7), ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 8), ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    return table


def decorate(canvas, doc, label="LEADPILOT AI  /  PRODUCT REQUIREMENTS"):
    canvas.saveState()
    width, height = A4
    canvas.setFillColor(BURGUNDY)
    canvas.rect(0, height-5*mm, width, 5*mm, fill=1, stroke=0)
    canvas.setStrokeColor(LINE)
    canvas.line(20*mm, 18*mm, width-20*mm, 18*mm)
    canvas.setFont("Segoe", 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(20*mm, 13*mm, label)
    canvas.drawRightString(width-20*mm, 13*mm, f"{doc.page}")
    canvas.restoreState()


def main():
    source = SOURCE.read_text(encoding="utf-8")
    ast = mistune.create_markdown(renderer="ast", plugins=["table"])(source)
    story = []
    for node in ast:
        kind = node["type"]
        if kind == "heading":
            level = node.get("attrs", {}).get("level", 2)
            story.append(paragraph(node, "title" if level == 1 else "h2" if level == 2 else "h3"))
            if level == 1:
                story.append(Spacer(1, 5*mm))
        elif kind == "paragraph": story.append(paragraph(node))
        elif kind == "list": story.append(list_flow(node))
        elif kind == "table":
            story.append(Spacer(1, 2*mm)); story.append(table_flow(node)); story.append(Spacer(1, 4*mm))
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(str(OUTPUT), pagesize=A4, leftMargin=20*mm, rightMargin=20*mm,
                            topMargin=20*mm, bottomMargin=24*mm, title="LeadPilot AI - Product Requirements Document",
                            author="Ali Haider / Agenryx Lab")
    doc.build(story, onFirstPage=decorate, onLaterPages=decorate)
    print(f"Created {OUTPUT}")


if __name__ == "__main__":
    main()
