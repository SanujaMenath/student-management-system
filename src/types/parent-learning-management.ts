import type { LearningMaterialItem } from '@/types/learning-materials';

export interface ParentLearningChild {
  id: string;
  first_name: string;
  last_name: string;
  class_id: number | null;
  class_name: string | null;
}

export type ParentLearningChildrenResult =
  | {
      success: true;
      children: ParentLearningChild[];
    }
  | {
      success: false;
      error: string;
    };

export interface ParentLearningCourse {
  subject: string;
  materials: LearningMaterialItem[];
}

export type ParentLearningPageResult =
  | {
      success: true;
      children: ParentLearningChild[];
      selectedChildId: string | null;
      courses: ParentLearningCourse[];
    }
  | {
      success: false;
      error: string;
    };
