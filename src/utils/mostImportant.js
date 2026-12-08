// "انتہائی اہم کام" — the admin's label on a task (task.isMostImportant from the API). A label only:
// it changes nothing about the task. A task never marked has no such field and reads as not marked.
export const MOST_IMPORTANT_LABEL = 'انتہائی اہم';

export function isMostImportant(task) {
  return task?.isMostImportant === true;
}
