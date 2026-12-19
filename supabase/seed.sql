-- TeamFlow Seed Data: 14 Members, 2 Teams, Project Settings, 5 Phases, 10 Milestones
-- Note: Email addresses are intentionally NULL until leadership invites members via Supabase Auth.

insert into public.profiles (id, full_name, role, specialization, avatar_initials) values
  ('10000000-0000-0000-0000-000000000001', 'Sarthak Choukse', 'admin', 'Project Lead', 'SC'),
  ('10000000-0000-0000-0000-000000000002', 'Pranjal Rai', 'admin', 'Co-Lead', 'PR'),
  ('10000000-0000-0000-0000-000000000003', 'Amaan Qureshi', 'member', 'Corpus Collection', 'AQ'),
  ('10000000-0000-0000-0000-000000000004', 'Shivansh Soni', 'member', 'Corpus Collection and PDF Extraction', 'SS'),
  ('10000000-0000-0000-0000-000000000005', 'Shaheen Khan', 'member', 'Cleaning and De-identification', 'SK'),
  ('10000000-0000-0000-0000-000000000006', 'Kashyap Sharma', 'member', 'NLP Annotation', 'KS'),
  ('10000000-0000-0000-0000-000000000007', 'Simran', 'member', 'Independent NLP Annotation', 'SI'),
  ('10000000-0000-0000-0000-000000000008', 'Keshav Gour', 'member', 'Evaluation and Statistics', 'KG'),
  ('10000000-0000-0000-0000-000000000009', 'Ashutosh Rajput', 'member', 'GitHub and Backend API', 'AR'),
  ('10000000-0000-0000-0000-000000000010', 'Tejas', 'member', 'AI Rewriting Model', 'TJ'),
  ('10000000-0000-0000-0000-000000000011', 'Ishu Vishwakarma', 'member', 'AI Model Comparison', 'IV'),
  ('10000000-0000-0000-0000-000000000012', 'Sujal', 'member', 'Chrome Extension', 'SJ'),
  ('10000000-0000-0000-0000-000000000013', 'Tanishq', 'member', 'Logging and Database', 'TN'),
  ('10000000-0000-0000-0000-000000000014', 'Sumedha Holkar', 'member', 'Testing and Documentation', 'SH')
on conflict (id) do nothing;

insert into public.teams (id, name, description) values
  ('20000000-0000-0000-0000-000000000001', 'Team 1 — Data, NLP and Evaluation', 'Corpus collection, PDF extraction, cleaning, de-identification, independent NLP annotation, and readability/statistical evaluation.'),
  ('20000000-0000-0000-0000-000000000002', 'Team 2 — Software and Tool Development', 'GitHub & FastAPI backend, AI plain-language rewriting & comparison, Chrome extension, logging database, and QA testing.')
on conflict (name) do nothing;

insert into public.team_members (team_id, user_id, role_in_team) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'Corpus Collection'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000004', 'Corpus Collection and PDF Extraction'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000005', 'Cleaning and De-identification'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000006', 'NLP Annotation'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000007', 'Independent NLP Annotation'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000008', 'Evaluation and Statistics'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000009', 'GitHub and Backend API'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000010', 'AI Rewriting Model'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000011', 'AI Model Comparison'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000012', 'Chrome Extension'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000013', 'Logging and Database'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000014', 'Testing and Documentation')
on conflict (team_id, user_id) do nothing;

insert into public.project_settings (id, project_name, institution, industry_partner, timezone) values
  ('30000000-0000-0000-0000-000000000001', 'Clarity Under Pressure: Co-Designing Plain-Language Tools for Engineering Incident Communication', 'Acropolis Institute of Technology and Research, Indore', 'Supersourcing, Indore', 'Asia/Kolkata')
on conflict (id) do nothing;

insert into public.project_phases (id, name, description, start_month, end_month, order_index) values
  ('40000000-0000-0000-0000-000000000001', 'Phase 1: Corpus Development', 'Document collection, extraction, cleaning, and de-identification (Months 1-4).', 1, 4, 1),
  ('40000000-0000-0000-0000-000000000002', 'Phase 2: Comprehension Barrier Analysis', 'Identify where engineering readers struggle (Months 3-6).', 3, 6, 2),
  ('40000000-0000-0000-0000-000000000003', 'Phase 3: AI Prototype Co-Design', 'Build and refine the browser tool (Months 5-9).', 5, 9, 3),
  ('40000000-0000-0000-0000-000000000004', 'Phase 4: Usability and Evaluation', 'Validate the tool with ethics-approved studies (Months 8-11).', 8, 11, 4),
  ('40000000-0000-0000-0000-000000000005', 'Phase 5: Dissemination', 'Final release of approved corpus, open-source code, and report (Months 10-12).', 10, 12, 5)
on conflict (id) do nothing;
