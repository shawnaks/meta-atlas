import { levelInfo } from '../lib/levels.js';

/** Slim explanatory band shown inside each chapter header for the active level lens. */
export default function LevelBar({ level, count, total, noun = 'clues', note = null }) {
  const info = levelInfo(level);
  const hasCount = typeof count === 'number' && typeof total === 'number' && total > 0;
  return (
    <div className="level-band">
      <div className="shell level-band-inner">
        <span className="level-band-badge">
          <i aria-hidden="true" />
          {info.label}
        </span>
        <p className="level-band-text">
          <strong>{info.tierName}.</strong>{' '}
          {hasCount ? `Showing ${count} of ${total} ${noun}. ` : ''}
          {note || info.bandNote}
        </p>
        <span className="level-band-hint">Level: change in header</span>
      </div>
    </div>
  );
}
