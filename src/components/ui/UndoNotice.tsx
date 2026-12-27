import React, { useEffect } from 'react';
import { usePlayground, useView } from '../../context/PlaygroundContext';

const VISIBLE_MS = 6000;

/** Says what just happened and offers the way back, at the bottom of the canvas. */
const UndoNotice: React.FC = () => {
  const { notice, dismissNotice, openWindow } = usePlayground();
  const { frame } = useView();

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(dismissNotice, VISIBLE_MS);
    return () => window.clearTimeout(id);
  }, [notice, dismissNotice]);

  // With a window open, the notice goes to the bottom of the screen instead
  const place = openWindow ? undefined : { left: frame.x + frame.w / 2, bottom: window.innerHeight - frame.y - frame.h + 8 };

  return (
    <div className="undo-notice" style={place} role="status">
      {notice && (
        <div className="undo-notice__card" key={notice.id}>
          <span className="undo-notice__text">{notice.text}</span>
          <button
            type="button"
            className="undo-notice__btn"
            onClick={() => {
              notice.undo();
              dismissNotice();
            }}
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
};

export default UndoNotice;
