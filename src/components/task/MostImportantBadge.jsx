import React from 'react'; // explicit import — see src/App.jsx's comment for why
import clsx from 'clsx';
import { MOST_IMPORTANT_LABEL } from '../../utils/mostImportant.js';

// The red "انتہائی اہم" tag on a task an admin marked "انتہائی اہم کام" (utils/mostImportant.js).
// Shown in the dashboard table, on the phone's task card and sheet, and in Task Details — to the
// admin and to the task's own ذمہ دار alike.
function MostImportantBadge({ className }) {
  return (
    <span
      data-most-important-badge=""
      className={clsx(
        'inline-flex shrink-0 items-center whitespace-nowrap rounded-tk-pill bg-red-600 px-[8px] text-[11.5px] font-semibold leading-[2] text-white max-md:text-[12px]',
        className
      )}
    >
      {MOST_IMPORTANT_LABEL}
    </span>
  );
}

export default MostImportantBadge;
