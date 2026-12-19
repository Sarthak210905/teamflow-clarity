import type {
  BlockerSeverity,
  DocumentStatus,
  TaskPriority,
  TaskStatus,
} from '../types/teamflow';

const STATUS_STYLES: Record<TaskStatus, { pill: string; dot: string }> = {
  'Not Started': {
    pill: 'bg-slate-50 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  },
  'In Progress': {
    pill: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-600',
  },
  'Submitted for Review': {
    pill: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  'Revision Required': {
    pill: 'bg-orange-50 text-orange-800 border-orange-200',
    dot: 'bg-orange-500',
  },
  Approved: {
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-600',
  },
  Blocked: {
    pill: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-600',
  },
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  Low: 'bg-slate-100/80 text-slate-600 border-slate-200',
  Medium: 'bg-sky-50 text-sky-700 border-sky-200',
  High: 'bg-amber-50 text-amber-700 border-amber-200',
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
};

const BLOCKER_STYLES: Record<BlockerSeverity, string> = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Critical: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${PRIORITY_STYLES[priority]}`}
    >
      {priority}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: BlockerSeverity }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${BLOCKER_STYLES[severity]}`}
    >
      {severity}
    </span>
  );
}

export function DocStatusBadge({ status }: { status: DocumentStatus }) {
  const tone =
    status === 'Approved'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'De-identified' || status === 'Annotated'
        ? 'bg-blue-50 text-blue-700 border-blue-200'
        : 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone}`}
    >
      {status}
    </span>
  );
}
