import os
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, KeepTogether, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    """Canvas subclass to calculate total pages dynamically and add header/footer."""
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_elements(num_pages)
            super().showPage()
        super().save()

    def draw_page_elements(self, page_count):
        self.saveState()
        
        # Header (Top of each page)
        self.setFont("Helvetica-Bold", 8)
        self.setFillColor(colors.HexColor("#1e293b"))
        self.drawString(54, 750, "DEEPFAKE FORENSICS & ORIGIN TRACING PLATFORM")
        self.setFont("Helvetica", 8)
        self.drawRightString(letter[0] - 54, 750, f"Case Report | Confidential")
        
        # Header line
        self.setStrokeColor(colors.HexColor("#e2e8f0"))
        self.setLineWidth(0.5)
        self.line(54, 742, letter[0] - 54, 742)
        
        # Footer (Bottom of each page)
        self.line(54, 55, letter[0] - 54, 55)
        self.setFont("Helvetica-Oblique", 7)
        self.setFillColor(colors.HexColor("#64748b"))
        self.drawString(54, 42, "DISCLAIMER: Automated analysis is an investigative aid and should not be treated as conclusive proof.")
        self.setFont("Helvetica", 8)
        self.drawRightString(letter[0] - 54, 42, f"Page {self._pageNumber} of {page_count}")
        
        self.restoreState()


def generate_forensic_report(case_data: dict, output_path: str) -> str:
    """
    Generate a professional forensic report PDF.
    case_data is a dictionary containing case, evidence, analysis, signals, and audit logs.
    """
    # Page settings: letter size (8.5 x 11 inches)
    # Margins: 0.75 inch (54 points)
    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=72,
        bottomMargin=72
    )

    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'ReportTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=15
    )
    
    h1_style = ParagraphStyle(
        'SectionHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#1e3a8a"),
        spaceBefore=12,
        spaceAfter=8
    )
    
    h2_style = ParagraphStyle(
        'SubSectionHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=8,
        spaceAfter=4
    )
    
    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#334155")
    )
    
    bullet_style = ParagraphStyle(
        'BulletCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        leftIndent=15,
        textColor=colors.HexColor("#334155")
    )

    bold_body_style = ParagraphStyle(
        'BoldBodyCustom',
        parent=body_style,
        fontName='Helvetica-Bold'
    )
    
    callout_style = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica-BoldOblique',
        fontSize=9.5,
        leading=14,
        textColor=colors.HexColor("#7f1d1d")
    )

    story = []

    # Title & Metadata
    story.append(Spacer(1, 10))
    story.append(Paragraph("FORENSIC EVIDENCE & ORIGIN REPORT", title_style))
    story.append(Spacer(1, 5))

    # Case Metadata Table
    case = case_data.get("case", {})
    metadata_data = [
        [
            Paragraph("<b>Case Reference:</b>", body_style), Paragraph(case.get("case_number", "N/A"), body_style),
            Paragraph("<b>Investigator:</b>", body_style), Paragraph(case.get("investigator", "N/A"), body_style)
        ],
        [
            Paragraph("<b>Case Title:</b>", body_style), Paragraph(case.get("title", "N/A"), body_style),
            Paragraph("<b>Date Generated:</b>", body_style), Paragraph(datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"), body_style)
        ],
        [
            Paragraph("<b>Priority Status:</b>", body_style), Paragraph(case.get("priority", "N/A"), body_style),
            Paragraph("<b>Case Status:</b>", body_style), Paragraph(case.get("status", "N/A"), body_style)
        ]
    ]
    
    t_meta = Table(metadata_data, colWidths=[1.25*inch, 2.25*inch, 1.25*inch, 2.25*inch])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f8fafc")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_meta)
    story.append(Spacer(1, 15))

    # Evidence details
    story.append(Paragraph("1. EVIDENCE DESCRIPTION", h1_style))
    evidence = case_data.get("evidence", [])
    
    if not evidence:
        story.append(Paragraph("No evidence files registered to this case.", body_style))
    else:
        for idx, ev in enumerate(evidence, start=1):
            story.append(Paragraph(f"<b>Evidence Item {idx}: {ev.get('filename')}</b>", h2_style))
            
            ev_table_data = [
                [Paragraph("<b>File Path:</b>", body_style), Paragraph(ev.get("file_path", "N/A"), body_style)],
                [Paragraph("<b>Media Type:</b>", body_style), Paragraph(ev.get("media_type", "N/A").upper(), body_style)],
                [Paragraph("<b>SHA-256 Hash:</b>", body_style), Paragraph(ev.get("sha256", "N/A"), body_style)],
                [Paragraph("<b>Perceptual Hash:</b>", body_style), Paragraph(ev.get("perceptual_hash", "N/A"), body_style)],
                [Paragraph("<b>File Size:</b>", body_style), Paragraph(f"{ev.get('file_size', 0) / 1024 / 1024:.2f} MB", body_style)],
                [Paragraph("<b>Date Added:</b>", body_style), Paragraph(str(ev.get("created_at", "N/A")), body_style)]
            ]
            t_ev = Table(ev_table_data, colWidths=[1.5*inch, 5.5*inch])
            t_ev.setStyle(TableStyle([
                ('LINEBELOW', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
                ('VALIGN', (0,0), (-1,-1), 'TOP'),
                ('BOTTOMPADDING', (0,0), (-1,-1), 4),
                ('TOPPADDING', (0,0), (-1,-1), 4),
            ]))
            story.append(t_ev)
            story.append(Spacer(1, 8))
            
            # Show analysis results
            analysis = ev.get("analysis", {})
            if analysis:
                story.append(Paragraph("<b>2. AI AUTHENTICITY ANALYSIS</b>", h1_style))
                
                # Summary card
                score = analysis.get("overall_score", 0.0)
                verdict = analysis.get("verdict", "INCONCLUSIVE")
                confidence = analysis.get("confidence", 0.0)
                
                verdict_color = "#15803d" # green
                if verdict == "LIKELY_AI_GENERATED":
                    verdict_color = "#b91c1c" # red
                elif verdict == "SUSPICIOUS":
                    verdict_color = "#d97706" # amber
                elif verdict == "INCONCLUSIVE":
                    verdict_color = "#4b5563" # gray
                    
                verdict_p = Paragraph(f"<font color='{verdict_color}'><b>{verdict}</b></font>", bold_body_style)
                
                result_data = [
                    [Paragraph("<b>Authenticity Verdict:</b>", body_style), verdict_p],
                    [Paragraph("<b>AI-Generated Likelihood:</b>", body_style), Paragraph(f"{score * 100:.1f}%", body_style)],
                    [Paragraph("<b>Analysis Confidence:</b>", body_style), Paragraph(f"{confidence * 100:.1f}%", body_style)],
                    [Paragraph("<b>Model Version:</b>", body_style), Paragraph(analysis.get("model_version", "N/A"), body_style)]
                ]
                t_res = Table(result_data, colWidths=[2.2*inch, 4.8*inch])
                t_res.setStyle(TableStyle([
                    ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f1f5f9")),
                    ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
                    ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
                    ('BOTTOMPADDING', (0,0), (-1,-1), 5),
                    ('TOPPADDING', (0,0), (-1,-1), 5),
                ]))
                story.append(t_res)
                story.append(Spacer(1, 10))
                
                # Detected Signals
                story.append(Paragraph("<b>Detected Forensic Signals:</b>", h2_style))
                signals = analysis.get("signals", [])
                if not signals:
                    story.append(Paragraph("No anomalous forensic signals detected.", body_style))
                else:
                    for sig in signals:
                        sig_type = sig.get("signal_type", "").replace("_", " ").title()
                        sig_score = sig.get("score", 0.0)
                        sig_explanation = sig.get("explanation", "")
                        
                        story.append(Paragraph(
                            f"• <b>{sig_type}</b> (Severity: {sig_score*100:.1f}%): {sig_explanation}",
                            bullet_style
                        ))
                        story.append(Spacer(1, 3))
                story.append(Spacer(1, 10))

                # Heatmap / Frame Evidence visual insert
                # ELA image path is typically stored or can be resolved
                heatmap_filename = analysis.get("heatmap_path")
                if heatmap_filename:
                    # Let's see if ELA file exists on disk
                    file_dir = os.path.dirname(ev.get("file_path"))
                    heatmap_full_path = os.path.join(file_dir, heatmap_filename)
                    if os.path.exists(heatmap_full_path):
                        story.append(Paragraph("<b>Visual Explanation (Error Level Analysis Heatmap):</b>", h2_style))
                        story.append(Paragraph("Below is the ELA rendering. Suspicious regions show high contrast difference brightness.", body_style))
                        story.append(Spacer(1, 5))
                        try:
                            # Scaling image to fit page widths (approx 4.5inch width)
                            img_widget = Image(heatmap_full_path, width=4.5*inch, height=2.25*inch)
                            img_widget.hAlign = 'CENTER'
                            story.append(img_widget)
                            story.append(Spacer(1, 10))
                        except Exception as img_err:
                            story.append(Paragraph(f"<i>Could not render heatmap image: {img_err}</i>", body_style))
                
                # Spectrogram visual insert (for audio)
                spectrogram_filename = analysis.get("spectrogram_path")
                if spectrogram_filename:
                    file_dir = os.path.dirname(ev.get("file_path"))
                    spec_full_path = os.path.join(file_dir, spectrogram_filename)
                    if os.path.exists(spec_full_path):
                        story.append(Paragraph("<b>Voice Audio Spectrogram:</b>", h2_style))
                        story.append(Paragraph("Spectral density FFT image below identifies synthetic voice harmonic markers.", body_style))
                        story.append(Spacer(1, 5))
                        try:
                            img_widget = Image(spec_full_path, width=4.5*inch, height=1.8*inch)
                            img_widget.hAlign = 'CENTER'
                            story.append(img_widget)
                            story.append(Spacer(1, 10))
                        except Exception as img_err:
                            story.append(Paragraph(f"<i>Could not render spectrogram image: {img_err}</i>", body_style))

            # Provenance details
            prov = ev.get("provenance", {})
            if prov:
                story.append(Paragraph("<b>3. METADATA & PROVENANCE VALIDATION</b>", h1_style))
                
                prov_data = [
                    [Paragraph("<b>C2PA Content Credentials:</b>", body_style), Paragraph(prov.get("c2pa_status", "UNKNOWN"), body_style)],
                    [Paragraph("<b>EXIF Metadata Status:</b>", body_style), Paragraph(prov.get("exif_status", "UNKNOWN"), body_style)],
                    [Paragraph("<b>Provenance Findings:</b>", body_style), Paragraph(prov.get("provenance_notes", "N/A"), body_style)]
                ]
                t_prov = Table(prov_data, colWidths=[2.2*inch, 4.8*inch])
                t_prov.setStyle(TableStyle([
                    ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f8fafc")),
                    ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
                    ('VALIGN', (0,0), (-1,-1), 'TOP'),
                    ('BOTTOMPADDING', (0,0), (-1,-1), 5),
                    ('TOPPADDING', (0,0), (-1,-1), 5),
                ]))
                story.append(t_prov)
                story.append(Spacer(1, 10))

    # Page Break for Origin Tracing & Audit Log
    story.append(PageBreak())
    
    # Origin & Propagation Information
    story.append(Paragraph("4. MEDIA ORIGIN & PROPAGATION GRAPH", h1_style))
    nodes = case_data.get("propagation_nodes", [])
    if not nodes:
        story.append(Paragraph("No media propagation or origin tracking records added to this case.", body_style))
    else:
        story.append(Paragraph("The following platforms and re-uploads have been identified matching the media's perceptual hash:", body_style))
        story.append(Spacer(1, 6))
        
        prop_header = [
            Paragraph("<b>Platform</b>", bold_body_style),
            Paragraph("<b>URL</b>", bold_body_style),
            Paragraph("<b>Date Detected</b>", bold_body_style),
            Paragraph("<b>Similarity Score</b>", bold_body_style),
            Paragraph("<b>Type</b>", bold_body_style)
        ]
        prop_table_data = [prop_header]
        
        for node in nodes:
            prop_table_data.append([
                Paragraph(node.get("platform", "N/A"), body_style),
                Paragraph(node.get("url", "N/A"), body_style),
                Paragraph(str(node.get("timestamp", "N/A")), body_style),
                Paragraph(f"{node.get('similarity_score', 1.0)*100:.1f}%", body_style),
                Paragraph(node.get("source_type", "RE-UPLOAD"), body_style)
            ])
            
        t_prop = Table(prop_table_data, colWidths=[1.2*inch, 2.3*inch, 1.5*inch, 1.0*inch, 1.0*inch])
        t_prop.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#cbd5e1")),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
            ('TOPPADDING', (0,0), (-1,-1), 5),
        ]))
        story.append(t_prop)
    story.append(Spacer(1, 15))

    # Audit Trail / Chain of Custody
    story.append(Paragraph("5. EVIDENCE CHAIN OF CUSTODY (AUDIT TRAIL)", h1_style))
    audit_logs = case_data.get("audit_logs", [])
    if not audit_logs:
        story.append(Paragraph("No audit logs registered for this case.", body_style))
    else:
        audit_header = [
            Paragraph("<b>Action</b>", bold_body_style),
            Paragraph("<b>Operator</b>", bold_body_style),
            Paragraph("<b>Timestamp</b>", bold_body_style),
            Paragraph("<b>Event Log Details</b>", bold_body_style)
        ]
        audit_table_data = [audit_header]
        
        for log in audit_logs:
            audit_table_data.append([
                Paragraph(log.get("action", "N/A"), body_style),
                Paragraph(log.get("user", "N/A"), body_style),
                Paragraph(str(log.get("timestamp", "N/A")), body_style),
                Paragraph(log.get("details", "N/A"), body_style)
            ])
            
        t_audit = Table(audit_table_data, colWidths=[1.5*inch, 1.0*inch, 1.5*inch, 3.0*inch])
        t_audit.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#cbd5e1")),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
            ('TOPPADDING', (0,0), (-1,-1), 5),
        ]))
        story.append(t_audit)
    story.append(Spacer(1, 15))

    # Methodology & Limitations
    story.append(Paragraph("6. ANALYSIS METHODOLOGY & LIMITATIONS", h1_style))
    
    methodology_p = (
        "<b>Methodology:</b> The forensics pipeline utilizes pixel-level spatial compression analysis "
        "(Error Level Analysis), JPEG double-compression boundaries, local noise pattern standard-deviation "
        "variance mapping, and Fast Fourier Transform (FFT) spectrogram frequency audits for voice authenticity. "
        "Origin identification matches images using a 64-bit Difference Hash (dHash) comparing horizontal gradients. "
        "Provenance data checking parses standard EXIF structures and audits raw files for Adobe/Truepic C2PA signatures."
    )
    story.append(Paragraph(methodology_p, body_style))
    story.append(Spacer(1, 6))
    
    limitations_p = (
        "<b>Limitations:</b> Forensic indicators can be eroded by downscaling, active watermarking, or re-compression "
        "steps applied during transport over social media chat clients. Metadata and EXIF stripping are standard web "
        "behaviors and are not standalone evidence of malicious editing. Confident classifications require multi-modal signals."
    )
    story.append(Paragraph(limitations_p, body_style))
    story.append(Spacer(1, 15))

    # Disclaimer Callout Box
    story.append(Paragraph("CRITICAL INVESTIGATIVE NOTICE", h2_style))
    disclaimer_text = (
        "WARNING: Automated analysis is an investigative aid and should not be treated as conclusive proof "
        "of authenticity or manipulation. All findings should be cross-referenced with additional forensic corroboration."
    )
    
    t_disc = Table([[Paragraph(disclaimer_text, callout_style)]], colWidths=[7.0*inch])
    t_disc.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#fef2f2")),
        ('BORDER', (0,0), (-1,-1), 1.5, colors.HexColor("#ef4444")),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
    ]))
    story.append(t_disc)

    # Build the document
    doc.build(story, canvasmaker=NumberedCanvas)
    return output_path
