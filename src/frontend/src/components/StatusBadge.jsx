import { classeStatus } from "../utils/formato.js";

export default function StatusBadge({ status }) {
  return <span className={`status-badge ${classeStatus(status)}`}>{status || "Não iniciada"}</span>;
}
