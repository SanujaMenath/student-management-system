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

export type ParentLearningMaterial = Pick<
  LearningMaterialItem,
  | 'id'
  | 'title'
  | 'description'
  | 'subject'
  | 'class_id'
  | 'file_name'
  | 'file_size'
  | 'file_type'
  | 'created_at'
  | 'class_name'
>;

export type ParentLearningMaterialsResult =
  | {
      success: true;
      materials: ParentLearningMaterial[];
    }
  | {
      success: false;
      error: string;
    };

export interface ParentLearningCourse {
  subject: string;
  materials: ParentLearningMaterial[];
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
