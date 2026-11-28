/**
 * Deliberately no camera/incident-severity breakdown here — that was the
 * dedicated Admin Monitoring module's metrics, removed as a standalone
 * product area. openIncidents is kept because it's genuine operational
 * context for the Service module (a service request often originates from
 * one), not because this is a monitoring dashboard.
 */
export interface DashboardSummary {
  activeOrganizations: number;
  activeSites: number;
  openServiceRequests: number;
  activeWorkOrders: number;
  scheduledWorkOrders: number;
  openIncidents: number;
  activeContracts: number;
  contractsNeedingAttention: number;
}

export interface AdminActivityItemView {
  id: string;
  label: string;
  siteName: string;
  equipmentName: string | null;
  detail: string | null;
  occurredAt: string;
}
