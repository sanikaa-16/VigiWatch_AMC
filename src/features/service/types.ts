export type ServiceRequestStatus = "REQUESTED" | "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

/**
 * Deliberately only id + name — never phone/employee_code/specialization/
 * auth_user_id. The technicians_client_read_assigned RLS policy only lets a
 * client read rows for technicians assigned to their own org's work orders,
 * but RLS is row-level, not column-level, so the application query itself
 * must keep the select list this narrow (see features/service/queries.ts).
 */
export interface TechnicianRef {
  id: string;
  name: string;
}

/** Customer-facing view of one service request, ready to render. */
export interface ServiceRequestView {
  id: string;
  siteName: string;
  description: string;
  status: ServiceRequestStatus;
  statusLabel: string;
  createdAt: string;
  updatedAt: string;
  technician: TechnicianRef | null;
  /** The current work order's scheduled visit window, if one has been scheduled. */
  scheduledStart: string | null;
  scheduledEnd: string | null;
}
