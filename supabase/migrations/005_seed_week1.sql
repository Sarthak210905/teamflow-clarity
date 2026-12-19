-- 005_seed_week1.sql
-- Preloads the 10 project milestones and all 13 Week 1 Foundation tasks (Days 1-7)
-- into Supabase PostgreSQL. All tasks start as 'Not Started'. Idempotent (safe to re-run).

-- 1. Milestones (12-Month Roadmap)
insert into public.milestones (id, phase_id, title, description, start_day_offset, end_day_offset, team_id, ethics_required) values
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', '30-Day MVP Kickoff & Foundation', 'Week 1-4 execution target: initial corpus, API, rewriting model, extension, and logging.', 1, 30, null, false),
  ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000001', 'Candidate Document Collection (~20,000 words)', 'Collect and log ~20,000 words of candidate engineering safety documents.', 1, 75, '20000000-0000-0000-0000-000000000001', false),
  ('50000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000001', 'Final Approved Corpus (~15,000 words)', 'Cleaned, de-identified, and annotated 15,000-word real corpus with document & cleaning logs.', 60, 120, '20000000-0000-0000-0000-000000000001', false),
  ('50000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000002', 'Annotation Guide & Independent Annotation', 'Finalized annotation guide, independent annotation, and inter-annotator agreement analysis.', 61, 150, '20000000-0000-0000-0000-000000000001', false),
  ('50000000-0000-0000-0000-000000000005', '40000000-0000-0000-0000-000000000002', 'Comprehension Barrier Taxonomy & Expert Review', 'Published taxonomy of engineering comprehension barriers reviewed by domain experts.', 120, 180, '20000000-0000-0000-0000-000000000001', false),
  ('50000000-0000-0000-0000-000000000006', '40000000-0000-0000-0000-000000000003', 'AI Rewriting Model, Comparison & Backend API', 'Baseline rewriting model, multi-model safety comparison, and FastAPI backend.', 121, 220, '20000000-0000-0000-0000-000000000002', false),
  ('50000000-0000-0000-0000-000000000007', '40000000-0000-0000-0000-000000000003', 'Chrome Extension, Logging & Accept/Reject Workflow', 'End-to-end browser tool with action logging and safety-check flags.', 180, 270, '20000000-0000-0000-0000-000000000002', false),
  ('50000000-0000-0000-0000-000000000008', '40000000-0000-0000-0000-000000000004', 'Evaluation Materials (Cloze, NASA-TLX, Scripts)', 'Synthetic/non-participant tested evaluation forms, cloze tests, and NASA-TLX scripts.', 211, 270, '20000000-0000-0000-0000-000000000001', false),
  ('50000000-0000-0000-0000-000000000009', '40000000-0000-0000-0000-000000000004', 'Think-Aloud, Co-Design & 45-Practitioner Study', '8 think-aloud sessions, 2 co-design workshops, 3 domain experts, 45-practitioner study (ONLY after ethics approval).', 240, 330, null, true),
  ('50000000-0000-0000-0000-000000000010', '40000000-0000-0000-0000-000000000005', 'Final Report, Open-Source Code & Approved Corpus Release', 'Final project report, technical docs, open-source repo, and legally approved corpus release.', 271, 365, null, false)
on conflict (id) do nothing;

-- 2. Week 1 Foundation Tasks (13 Tasks, Days 1-7, Status: Not Started)
insert into public.tasks (id, title, description, deliverable, definition_of_done, team_id, priority, status, start_day_offset, due_day_offset, milestone_id, reviewer_id, created_by) values
  (
    '60000000-0000-0000-0000-000000000001',
    'W1: Collect 3 sample safety documents & initial log',
    'Read project overview and document collection guide; identify suitable public engineering safety documents; record source, title, publication date, and word count.',
    'Initial document log (3 sample documents)',
    array['3 public engineering safety docs collected', 'Source, title, date, and word count recorded', 'Originals kept unedited'],
    '20000000-0000-0000-0000-000000000001',
    'High',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000002',
    'W1: Set up Python & test PDF text extraction on 3 PDFs',
    'Learn PDF text extraction, install Python and required libraries, and test extraction on three sample PDFs.',
    'Working PDF extraction test',
    array['Python environment configured', 'Extraction tested on 3 sample PDFs', 'Extraction failures noted'],
    '20000000-0000-0000-0000-000000000001',
    'High',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000003',
    'W1: Study cleaning & prepare de-identification checklist',
    'Study text cleaning and de-identification; identify personal names, company names, locations, and identifying details; prepare a cleaning checklist.',
    'Cleaning checklist',
    array['De-identification rules documented', 'Checklist covers names, companies, locations, IDs'],
    '20000000-0000-0000-0000-000000000001',
    'High',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000004',
    'W1: Draft initial annotation label definitions & guide',
    'Study annotation concepts, identify possible comprehension barriers, and draft annotation label definitions.',
    'Initial annotation guide',
    array['Comprehension barrier types defined', 'Label definitions include clear boundaries'],
    '20000000-0000-0000-0000-000000000001',
    'High',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000005',
    'W1: Practice independent annotation on 3 sample docs',
    'Study annotation guidelines and independently practice on three sample documents.',
    'Three practice annotations',
    array['3 sample documents annotated independently', 'Questions/ambiguities logged'],
    '20000000-0000-0000-0000-000000000001',
    'Medium',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000006',
    'W1: Explore textstat & build initial readability script',
    'Learn Python text analysis, explore textstat, and begin readability analysis script.',
    'Initial readability script',
    array['textstat installed and verified', 'Script outputs readability scores on sample text'],
    '20000000-0000-0000-0000-000000000001',
    'Medium',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000007',
    'W1: Create GitHub repo, folder structure & dummy FastAPI',
    'Create GitHub repository, set up project folder structure, prepare README, and build a basic FastAPI endpoint.',
    'Working repository and dummy API',
    array['GitHub repo initialized with README', 'FastAPI health/dummy endpoint responds locally'],
    '20000000-0000-0000-0000-000000000002',
    'High',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000008',
    'W1: Explore open model & create 5 before/after examples',
    'Study plain-language rewriting, explore a free/open model, and prepare an initial rewriting prompt.',
    'Five initial before/after examples',
    array['Open model tested', '5 before/after examples documented with prompt'],
    '20000000-0000-0000-0000-000000000002',
    'High',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000009',
    'W1: Explore 2nd rewriting model & initial comparison sheet',
    'Explore a second model or alternative prompting approach and compare initial rewriting results.',
    'Initial model comparison sheet',
    array['Second model/prompt evaluated', 'Comparison sheet created'],
    '20000000-0000-0000-0000-000000000002',
    'Medium',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000010',
    'W1: Set up Chrome Manifest V3 extension with Hello popup',
    'Learn Chrome Manifest V3 basics, set up extension project, and build a simple popup.',
    'Working Hello extension',
    array['Manifest V3 config valid', 'Extension loads in Chrome and renders popup'],
    '20000000-0000-0000-0000-000000000002',
    'Medium',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000011',
    'W1: Design event logging fields & database schema',
    'Design event logging fields, plan the database structure, and prepare sample log records.',
    'Logging schema',
    array['Event fields defined (accept/reject/original/rewrite)', 'Sample log records documented'],
    '20000000-0000-0000-0000-000000000002',
    'Medium',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000012',
    'W1: Prepare test sentences, checklist & README outline',
    'Prepare test sentences, create a testing checklist, and draft README documentation outline.',
    'Initial test sheet',
    array['Test sentences compiled', 'Testing checklist & README outline drafted'],
    '20000000-0000-0000-0000-000000000002',
    'Medium',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001'
  ),
  (
    '60000000-0000-0000-0000-000000000013',
    'W1: Confirm scope, kickoff date, ethics & weekly reviews',
    'Confirm project scope and responsibilities, establish shared workspace, confirm official kickoff date, confirm document permissions and ethics requirements, and set up weekly review meetings.',
    'Confirmed kickoff date, ethics checklist & review cadence',
    array['Official kickoff date entered in Settings', 'Ethics & permission rules confirmed', 'Weekly review schedule active'],
    '20000000-0000-0000-0000-000000000001',
    'Urgent',
    'Not Started',
    1,
    7,
    '50000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001'
  )
on conflict (id) do nothing;

-- 3. Assign Week 1 Tasks to the 14 Members
insert into public.task_assignees (task_id, user_id) values
  ('60000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003'), -- Amaan Qureshi
  ('60000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000004'), -- Shivansh Soni
  ('60000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000005'), -- Shaheen Khan
  ('60000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000006'), -- Kashyap Sharma
  ('60000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000007'), -- Simran
  ('60000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000008'), -- Keshav Gour
  ('60000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000009'), -- Ashutosh Rajput
  ('60000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000010'), -- Tejas
  ('60000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000011'), -- Ishu Vishwakarma
  ('60000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000012'), -- Sujal
  ('60000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000013'), -- Tanishq
  ('60000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000014'), -- Sumedha Holkar
  ('60000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000001'), -- Sarthak Choukse
  ('60000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000002')  -- Pranjal Rai
on conflict (task_id, user_id) do nothing;
