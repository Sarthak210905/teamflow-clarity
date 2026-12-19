import { describe, expect, it } from 'vitest';
import { INITIAL_DEMO_STATE } from '../data/projectSeed';
import {
  createBlocker,
  createDocumentRecord,
  createTask,
  deleteTask,
  reviewTaskSubmission,
  submitDailyUpdate,
  submitTaskDeliverable,
  updateMemberTaskStatus,
  updateProjectSettings,
  updateTaskDetails,
} from '../services/teamflowStore';
import { isTaskOverdue, resolveOffsetDate } from '../utils/dates';

const leadSarthak = INITIAL_DEMO_STATE.profiles[0];
const leadPranjal = INITIAL_DEMO_STATE.profiles[1];
const memberAmaan = INITIAL_DEMO_STATE.profiles[2];
const memberShivansh = INITIAL_DEMO_STATE.profiles[3];

describe('TeamFlow Seed Data & Project Rules', () => {
  it('preloads 14 members, 2 teams, 5 phases, 10 milestones, and Not Started 30-day tasks', () => {
    expect(INITIAL_DEMO_STATE.profiles).toHaveLength(14);
    expect(INITIAL_DEMO_STATE.teams).toHaveLength(2);
    expect(INITIAL_DEMO_STATE.projectPhases).toHaveLength(5);
    expect(INITIAL_DEMO_STATE.milestones).toHaveLength(10);
    expect(INITIAL_DEMO_STATE.tasks.length).toBeGreaterThanOrEqual(30);

    // No invented emails and no pre-completed tasks
    for (const p of INITIAL_DEMO_STATE.profiles) {
      expect(p.email).toBeNull();
    }
    for (const t of INITIAL_DEMO_STATE.tasks) {
      expect(t.status).toBe('Not Started');
    }
  });

  it('calculates relative offsets and overdue status accurately', () => {
    expect(resolveOffsetDate('2026-01-01', 1)).toBe('2026-01-01');
    expect(resolveOffsetDate('2026-01-01', 7)).toBe('2026-01-07');
    expect(resolveOffsetDate(null, 7)).toBeNull();

    const task = INITIAL_DEMO_STATE.tasks[0]; // due_day_offset = 7
    const settings = { ...INITIAL_DEMO_STATE.projectSettings, start_date: '2026-01-01' };
    expect(isTaskOverdue(task, settings, '2026-01-07')).toBe(false);
    expect(isTaskOverdue(task, settings, '2026-01-08')).toBe(true);
  });
});

describe('TeamFlow Role-Based Access Control & Task Workflow', () => {
  it('blocks non-admin members from creating tasks, deleting tasks, or editing settings', async () => {
    await expect(
      createTask(
        memberAmaan,
        {
          title: 'Unauthorized task',
          description: 'Test',
          deliverable: 'None',
          definition_of_done: [],
          team_id: INITIAL_DEMO_STATE.teams[0].id,
          priority: 'Low',
          start_day_offset: 1,
          due_day_offset: 7,
          start_date: null,
          due_date: null,
          milestone_id: null,
          reviewer_id: leadSarthak.id,
          reference_links: '',
          assigneeIds: [memberAmaan.id],
          dependencyIds: [],
        },
        INITIAL_DEMO_STATE
      )
    ).rejects.toThrow(/Leadership/i);

    await expect(
      deleteTask(memberAmaan, INITIAL_DEMO_STATE.tasks[0].id, INITIAL_DEMO_STATE)
    ).rejects.toThrow(/Leadership/i);

    await expect(
      updateProjectSettings(memberAmaan, { start_date: '2026-01-01' }, INITIAL_DEMO_STATE)
    ).rejects.toThrow(/Leadership/i);
  });

  it('enforces deliverable requirement, preserves revision history, blocks self-approval, and requires reopen reason', async () => {
    const taskId = 't-w1-amaan';

    // Member starts task
    let state = await updateMemberTaskStatus(
      memberAmaan,
      taskId,
      'In Progress',
      INITIAL_DEMO_STATE
    );
    expect(state.tasks.find((t) => t.id === taskId)?.status).toBe('In Progress');

    // Cannot submit empty deliverable
    await expect(
      submitTaskDeliverable(memberAmaan, taskId, '', '', state)
    ).rejects.toThrow(/required/i);

    // Submit Revision #1
    state = await submitTaskDeliverable(
      memberAmaan,
      taskId,
      'Logged 3 safety documents.',
      'https://example.com/log-v1',
      state
    );
    expect(state.tasks.find((t) => t.id === taskId)?.status).toBe('Submitted for Review');
    expect(state.taskSubmissions.filter((s) => s.task_id === taskId)).toHaveLength(1);

    // Member cannot approve own task
    await expect(
      reviewTaskSubmission(memberAmaan, taskId, 'Approved', 'LGTM', state)
    ).rejects.toThrow(/cannot approve/i);

    // Designated non-admin reviewer cannot give final approval
    await expect(
      reviewTaskSubmission(memberShivansh, taskId, 'Approved', 'Looks good', state)
    ).rejects.toThrow(/Leadership/i);

    // Lead requests revision
    state = await reviewTaskSubmission(
      leadSarthak,
      taskId,
      'Revision Required',
      'Add publication dates.',
      state
    );
    expect(state.tasks.find((t) => t.id === taskId)?.status).toBe('Revision Required');

    // Member submits Revision #2 (Revision #1 is preserved)
    state = await submitTaskDeliverable(
      memberAmaan,
      taskId,
      'Added publication dates.',
      'https://example.com/log-v2',
      state
    );
    const subs = state.taskSubmissions.filter((s) => s.task_id === taskId);
    expect(subs).toHaveLength(2);
    expect(subs[0].revision_number).toBe(2);

    // Lead approves
    state = await reviewTaskSubmission(
      leadPranjal,
      taskId,
      'Approved',
      'Verified all 3 documents.',
      state
    );
    expect(state.tasks.find((t) => t.id === taskId)?.status).toBe('Approved');

    // Reopening an approved task requires a recorded reason
    await expect(
      updateTaskDetails(leadSarthak, taskId, { status: 'In Progress' }, state)
    ).rejects.toThrow(/reason/i);

    state = await updateTaskDetails(
      leadSarthak,
      taskId,
      { status: 'In Progress', reopen_reason: 'Need updated word counts.' },
      state
    );
    expect(state.tasks.find((t) => t.id === taskId)?.status).toBe('In Progress');
    expect(state.reviewHistory.some((r) => r.decision === 'Reopened')).toBe(true);
  });

  it('supports daily updates, blockers, and dataset documents excluding synthetic text', async () => {
    let state = await submitDailyUpdate(
      memberAmaan,
      {
        user_id: memberAmaan.id,
        update_date: '2026-01-02',
        completed_today: 'Reviewed CSB reports.',
        next_steps: 'Extract PDF text with Shivansh.',
        is_blocked: false,
        blocker_description: '',
        needs_leadership_help: false,
      },
      INITIAL_DEMO_STATE
    );
    expect(state.dailyUpdates).toHaveLength(1);

    state = await createBlocker(
      memberShivansh,
      {
        title: 'Scanned PDF needs OCR',
        description: 'CSB-2024-002 is image-based.',
        related_task_id: 't-w1-shivansh',
        severity: 'High',
        date_reported: '2026-01-02',
        assigned_resolver: leadSarthak.id,
      },
      state
    );
    expect(state.blockers).toHaveLength(1);

    state = await createDocumentRecord(
      memberAmaan,
      {
        doc_code: 'CSB-2025-001',
        title: 'Refinery Valve Incident',
        source_org: 'US CSB',
        source_url: 'https://csb.gov',
        publication_date: '2025-01-10',
        document_type: 'Incident Report',
        extracted_section: 'Executive Summary',
        word_count: 1500,
        is_synthetic: false,
        reuse_permission_note: 'Public US federal report',
        collected_by: memberAmaan.id,
        checked_by: null,
        status: 'Approved',
        folder: 'annotated',
        safety_check_status: 'Verified',
        safety_notes: '',
      },
      state
    );
    state = await createDocumentRecord(
      memberAmaan,
      {
        doc_code: 'SYN-2025-001',
        title: 'Synthetic Test Sample',
        source_org: 'Internal',
        source_url: '',
        publication_date: null,
        document_type: 'Synthetic',
        extracted_section: 'Test',
        word_count: 5000,
        is_synthetic: true,
        reuse_permission_note: 'Synthetic only',
        collected_by: memberAmaan.id,
        checked_by: null,
        status: 'Approved',
        folder: 'logs',
        safety_check_status: 'Verified',
        safety_notes: '',
      },
      state
    );

    const approvedRealWords = state.documentRecords
      .filter((d) => !d.is_synthetic && d.status === 'Approved')
      .reduce((sum, d) => sum + d.word_count, 0);
    expect(approvedRealWords).toBe(1500);
  });
});
