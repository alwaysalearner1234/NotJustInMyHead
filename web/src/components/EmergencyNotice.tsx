import "./EmergencyNotice.css";

export default function EmergencyNotice() {
  return (
    <div className="emergency-notice" role="alert" data-testid="emergency-notice">
      <strong>This may be an emergency.</strong> If you are having severe or
      sudden symptoms, call 911 or your local emergency number now, or go to the
      nearest emergency room. Do not wait for an appointment.
    </div>
  );
}
