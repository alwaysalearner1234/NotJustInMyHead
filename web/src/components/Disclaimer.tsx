import { DISCLAIMER } from "../lib/disclaimer";

export default function Disclaimer() {
  return (
    <p className="disclaimer" data-testid="disclaimer">
      {DISCLAIMER}
    </p>
  );
}
