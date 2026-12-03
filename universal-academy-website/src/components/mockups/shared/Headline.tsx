/** The headline, always two lines: each line is nowrap and sized from the width of its own box. */
export default function Headline({ className }: { className?: string }) {
  return (
    <div className={`mk-fit ${className ?? ""}`}>
      <h1 className="mk-h1">
        <span className="mk-ln">
          <span data-in>Dedicated</span>
        </span>
        <span className="mk-ln">
          <span data-in>to excellence.</span>
        </span>
      </h1>
    </div>
  );
}
