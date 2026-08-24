import os
import sys

# Add the backend root directory to the python search path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

try:
    print("[TEST] Importing database modules...")
    from app.database import engine, Base, SessionLocal
    from app.models.models import Case, Evidence
    
    print("[TEST] Creating database tables (SQLite fallback)...")
    Base.metadata.create_all(bind=engine)
    
    print("[TEST] Seeding database with demo case and generating visual assets...")
    from app.services.seed_service import seed_demo_data
    db = SessionLocal()
    case_id = seed_demo_data(db)
    print(f"[TEST] Database seeded successfully! Generated Case ID: {case_id}")
    
    print("[TEST] Compiling Case Details for report...")
    from app.api.reports import build_case_report_data
    case_data = build_case_report_data(case_id, db)
    
    print("[TEST] Triggering PDF report generation...")
    from app.reports.report_generator import generate_forensic_report
    os.makedirs("./reports", exist_ok=True)
    output_path = f"./reports/report_TEST_CASE_{case_id}.pdf"
    generate_forensic_report(case_data, output_path)
    print(f"[TEST] PDF Report generated successfully at: {output_path}")
    
    print("\n==========================================")
    print("      VERIFICATION COMPLETED SUCCESSFULLY")
    print("==========================================")
    sys.exit(0)
    
except Exception as e:
    import traceback
    print("\n==========================================")
    print("          VERIFICATION FAILED")
    print("==========================================")
    traceback.print_exc()
    sys.exit(1)
