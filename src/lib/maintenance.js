import { colors } from './theme';

export const CATEGORIES = ['Equipment', 'AC', 'Electrical', 'Plumbing', 'CCTV', 'Access Control', 'Interior', 'Internet', 'General Maintenance'];
export const PRIORITIES = [
  { key: 'LOW', label: 'Low', color: colors.slate },
  { key: 'MEDIUM', label: 'Medium', color: colors.blue },
  { key: 'HIGH', label: 'High', color: colors.amber },
  { key: 'URGENT', label: 'Urgent', color: colors.red },
];
export const REQ_STATUS = {
  OPEN: { label: 'Open', color: colors.blue },
  UNDER_REVIEW: { label: 'Under review', color: colors.amber },
  ASSIGNED: { label: 'Assigned', color: colors.purple },
  IN_PROGRESS: { label: 'In progress', color: colors.cyan },
  COMPLETED: { label: 'Completed', color: colors.green },
  REJECTED: { label: 'Rejected', color: colors.red },
  CANCELLED: { label: 'Cancelled', color: colors.slate },
};
export const CONDITION = {
  new: { label: 'New', color: colors.blue },
  excellent: { label: 'Excellent', color: colors.green },
  good: { label: 'Good', color: colors.green },
  fair: { label: 'Fair', color: colors.amber },
  damaged: { label: 'Damaged', color: colors.red },
  under_maintenance: { label: 'Under maintenance', color: colors.purple },
  non_functional: { label: 'Non-functional', color: colors.red },
};
export const assetWhere = (a) => [a?.location?.name, a?.place?.name].filter(Boolean).join(' › ');
