const STATUS_MAP = {
  // Shipment statuses
  pending: { bg: 'warning-subtle', text: 'warning-emphasis', label: 'Pending' },
  accepted: { bg: 'info-subtle', text: 'info-emphasis', label: 'Accepted' },
  picked_up: { bg: 'primary-subtle', text: 'primary', label: 'Picked Up' },
  in_transit: { bg: 'primary', text: 'white', label: 'In Transit' },
  out_for_delivery: { bg: 'info', text: 'white', label: 'Out for Delivery' },
  delivered: { bg: 'success', text: 'white', label: 'Delivered' },
  cancelled: { bg: 'danger-subtle', text: 'danger', label: 'Cancelled' },
  rejected: { bg: 'danger', text: 'white', label: 'Rejected' },

  // Provider / Customer statuses
  approved: { bg: 'success-subtle', text: 'success', label: 'Approved' },
  suspended: { bg: 'secondary-subtle', text: 'secondary', label: 'Suspended' },
  active: { bg: 'success-subtle', text: 'success', label: 'Active' },
  inactive: { bg: 'secondary-subtle', text: 'secondary', label: 'Inactive' },

  // Driver / Vehicle
  available: { bg: 'success-subtle', text: 'success', label: 'Available' },
  on_trip: { bg: 'primary-subtle', text: 'primary', label: 'On Trip' },
  off_duty: { bg: 'secondary-subtle', text: 'secondary', label: 'Off Duty' },
  in_maintenance: { bg: 'warning-subtle', text: 'warning-emphasis', label: 'In Maintenance' },
  retired: { bg: 'secondary-subtle', text: 'secondary', label: 'Retired' },
  completed: { bg: 'primary-subtle', text: 'primary', label: 'Completed' },

  // Support & Inquiries
  open: { bg: 'primary-subtle', text: 'primary', label: 'Open' },
  in_progress: { bg: 'warning-subtle', text: 'warning-emphasis', label: 'In Progress' },
  resolved: { bg: 'success-subtle', text: 'success', label: 'Resolved' },
  closed: { bg: 'secondary-subtle', text: 'secondary', label: 'Closed' },
  new: { bg: 'primary-subtle', text: 'primary', label: 'New' },
  reviewed: { bg: 'info-subtle', text: 'info-emphasis', label: 'Reviewed' },
};

export default function StatusBadge({ status, label }) {
  const cfg = STATUS_MAP[status] || {
    bg: 'secondary-subtle',
    text: 'secondary',
    label: String(status || 'Unknown').replace(/_/g, ' '),
  };
  return (
    <span className={`badge bg-${cfg.bg} text-${cfg.text} badge-status text-capitalize`}>
      {label || cfg.label}
    </span>
  );
}
