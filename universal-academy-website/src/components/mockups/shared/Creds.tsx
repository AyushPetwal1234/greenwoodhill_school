import { school } from "@/content/school";

/** One quiet line: the board (CISCE: ICSE and ISC) and the founding year, both from the school's site. */
export default function Creds({ className }: { className?: string }) {
  return (
    <p className={`mk-creds ${className ?? ""}`} data-in>
      <span>
        Affiliated to {school.board}, New Delhi · {school.boardExams}
      </span>
      <i aria-hidden="true" />
      <span>
        Est. {school.founded.month} {school.founded.year}
      </span>
    </p>
  );
}
