export function getParentLearningCourseSlug(subject: string): string {
  return subject
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getParentLearningCourseSubject(
  slug: string,
  subjects: readonly string[]
): string | null {
  const normalizedSlug = getParentLearningCourseSlug(
    decodeURIComponentSafely(slug)
  );

  if (!normalizedSlug) return null;

  return (
    subjects.find(
      (subject) => getParentLearningCourseSlug(subject) === normalizedSlug
    ) ?? null
  );
}

export function decodeURIComponentSafely(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
