import { router } from 'expo-router';

export function openLessonDetail(lessonId: string): void {
  router.push({
    pathname: '/(app)/lesson/[lessonId]',
    params: { lessonId },
  });
}

export function openLessonMap(): void {
  router.push('/(app)/lesson-map');
}
