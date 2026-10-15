import { colors } from '../lib/theme';

// Task status / priority presentation shared by the task list and detail.
export const TASK_STATUS = {
  PENDING: { label: 'Not started', color: colors.slate },
  IN_PROGRESS: { label: 'In progress', color: colors.blue },
  SUBMITTED: { label: 'Submitted', color: colors.purple },
  UNDER_REVIEW: { label: 'Under review', color: colors.purple },
  WAITING_FOR_APPROVAL: { label: 'Awaiting approval', color: colors.purple },
  COMPLETED: { label: 'Completed', color: colors.green },
  APPROVED: { label: 'Approved', color: colors.green },
  REJECTED: { label: 'Revision needed', color: colors.red },
  OVERDUE: { label: 'Overdue', color: colors.red },
  CANCELLED: { label: 'Cancelled', color: colors.dim },
};

export const PRIORITY = {
  LOW: { label: 'Low', color: colors.slate },
  MEDIUM: { label: 'Medium', color: colors.blue },
  HIGH: { label: 'High', color: colors.amber },
  URGENT: { label: 'Urgent', color: colors.red },
  CRITICAL: { label: 'Critical', color: colors.red },
};

export const DONE = ['COMPLETED', 'APPROVED', 'CANCELLED'];
export const WAITING = ['SUBMITTED', 'UNDER_REVIEW', 'WAITING_FOR_APPROVAL'];
