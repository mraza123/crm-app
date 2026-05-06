export interface DispatchJob {
  id: number;
  status: "DISPATCHED" | "STARTED" | "COMPLETED";
  booking_date: string;
  time_window_id: number;
  window_label: string;
  start_time: string;
  end_time: string;
  destination: string | null;
  notes: string | null;
  started_at: string | null;
}

export interface Job {
  id: number;
  firstName: string | null;
  lastName: string | null;
  registration: string;
  phone: string;
  postcode: string;
  address: string | null;
  collection_address: string | null;
  quoteValue: number;
  dispatch_job: DispatchJob;
  window_label?: string; // Added during flattening
}
