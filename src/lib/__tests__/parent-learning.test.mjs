import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getParentLearningCourseSlug,
  getParentLearningCourseSubject,
} from '../parent-learning-slugs.ts';

const { createClientMock, signedUrlMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  signedUrlMock: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: createClientMock,
}));
vi.mock('@/lib/learning-materials-storage', () => ({
  uploadLearningMaterialFile: vi.fn(),
  deleteLearningMaterialFile: vi.fn(),
  getLearningMaterialSignedUrl: signedUrlMock,
}));
vi.mock('@/lib/auth/guards', () => ({
  getAuthenticatedStaffContext: vi.fn(),
}));
vi.mock('@/lib/supabase/filter-utils', () => ({
  escapePostgrestFilterPattern: (value) => value,
}));
vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

const { getParentLearningMaterials, getParentMaterialDownloadUrl } =
  await import('../../actions/learning-materials.ts');
const { getMyChildrenForLearning } =
  await import('../../actions/children.ts');

const materialId = '00000000-0000-4000-8000-000000000001';

describe('parent learning course slugs', () => {
  it('normalizes a subject into a URL slug', () => {
    expect(getParentLearningCourseSlug(' Art and Craft ')).toBe('art-and-craft');
  });

  it('finds the matching subject from a slug', () => {
    expect(
      getParentLearningCourseSubject('ART-AND-CRAFT', ['Art and Craft'])
    ).toBe('Art and Craft');
  });

  it('returns null for an unknown or malformed slug', () => {
    expect(
      getParentLearningCourseSubject('unknown', ['Mathematics'])
    ).toBeNull();
    expect(
      getParentLearningCourseSubject('%', ['Mathematics'])
    ).toBeNull();
  });
});

function createSupabaseMock({
  user = { id: 'parent-1' },
  role = 'parent',
  children = [],
  materials = [],
  material = null,
  enrolledClassIds = [],
} = {}) {
  const queries = [];

  const client = {
    auth: {
      getUser: async () => ({ data: { user }, error: null }),
    },
    from(table) {
      const filters = {};
      let limited = false;

      const query = {
        select() {
          return this;
        },
        eq(column, value) {
          filters[column] = value;
          return this;
        },
        order() {
          return this;
        },
        limit() {
          limited = true;
          return this;
        },
        maybeSingle() {
          queries.push({ table, filters: { ...filters } });
          if (table === 'profiles') {
            return Promise.resolve({
              data: role ? { role } : null,
              error: null,
            });
          }
          if (table === 'students' && limited) {
            const isEnrolled = enrolledClassIds.includes(
              Number(filters.class_id)
            );
            return Promise.resolve({
              data: isEnrolled ? { id: 'child-in-class' } : null,
              error: null,
            });
          }
          if (table === 'students') {
            const child = children.find(
              (item) =>
                item.id === filters.id &&
                item.parent_id === filters.parent_id
            );
            return Promise.resolve({
              data: child ? { class_id: child.class_id } : null,
              error: null,
            });
          }
          if (table === 'learning_materials') {
            return Promise.resolve({
              data:
                material && material.id === filters.id
                  ? {
                      class_id: material.class_id,
                      storage_path: material.storage_path,
                    }
                  : null,
              error: null,
            });
          }
          return Promise.resolve({ data: null, error: null });
        },
        then(resolve, reject) {
          queries.push({ table, filters: { ...filters } });
          const data =
            table === 'students'
              ? children.filter(
                  (item) => item.parent_id === filters.parent_id
                )
              : table === 'learning_materials'
                ? materials.filter(
                    (item) => Number(item.class_id) === Number(filters.class_id)
                  )
                : [];
          return Promise.resolve({ data, error: null }).then(resolve, reject);
        },
      };

      return query;
    },
  };

  return { client, queries };
}

describe('parent learning server actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signedUrlMock.mockResolvedValue({
      signedUrl: 'https://storage.example.test/signed-file',
      error: null,
    });
  });

  it('returns only materials for the selected child’s class', async () => {
    const { client, queries } = createSupabaseMock({
      children: [
        { id: 'child-1', parent_id: 'parent-1', class_id: 7 },
      ],
      materials: [
        {
          id: materialId,
          title: 'Math worksheet',
          description: null,
          subject: 'Mathematics',
          class_id: '7',
          file_name: 'math.pdf',
          file_size: '2048',
          file_type: 'PDF',
          created_at: '2027-01-01T00:00:00.000Z',
          classes: { name: 'Class 1' },
        },
        {
          id: '00000000-0000-4000-8000-000000000002',
          title: 'Other class material',
          description: null,
          subject: 'Science',
          class_id: 8,
          file_name: 'science.pdf',
          file_size: 1024,
          file_type: 'PDF',
          created_at: '2027-01-01T00:00:00.000Z',
          classes: { name: 'Class 2' },
        },
      ],
    });
    createClientMock.mockResolvedValue(client);

    const result = await getParentLearningMaterials('child-1');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.materials).toHaveLength(1);
      expect(result.materials[0].class_id).toBe(7);
      expect(result.materials[0].class_name).toBe('Class 1');
      expect(result.materials[0].file_size).toBe(2048);
    }
    expect(
      queries.some(
        (query) =>
          query.table === 'learning_materials' &&
          query.filters.class_id === 7
      )
    ).toBe(true);
  });

  it('does not fetch materials for a child not linked to the parent', async () => {
    const { client, queries } = createSupabaseMock();
    createClientMock.mockResolvedValue(client);

    const result = await getParentLearningMaterials('unlinked-child');

    expect(result.success).toBe(false);
    expect(
      queries.some((query) => query.table === 'learning_materials')
    ).toBe(false);
  });

  it('rejects non-parent accounts from the parent materials action', async () => {
    createClientMock.mockResolvedValue(
      createSupabaseMock({ role: 'staff' }).client
    );

    const result = await getParentLearningMaterials('child-1');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toMatch(/Only parent accounts/);
    }
  });

  it('returns a signed download URL when the parent is enrolled in the class', async () => {
    createClientMock.mockResolvedValue(
      createSupabaseMock({
        material: {
          id: materialId,
          class_id: 7,
          storage_path: 'classes/7/file.pdf',
        },
        enrolledClassIds: [7],
      }).client
    );

    const result = await getParentMaterialDownloadUrl(materialId);

    expect(result.signedUrl).toBe(
      'https://storage.example.test/signed-file'
    );
    expect(signedUrlMock).toHaveBeenCalledWith(
      expect.anything(),
      'classes/7/file.pdf',
      3600
    );
  });

  it('does not sign a download for a class the parent is not enrolled in', async () => {
    createClientMock.mockResolvedValue(
      createSupabaseMock({
        material: {
          id: materialId,
          class_id: 7,
          storage_path: 'classes/7/file.pdf',
        },
      }).client
    );

    const result = await getParentMaterialDownloadUrl(materialId);

    expect(result.signedUrl).toBeNull();
    expect(result.error).toMatch(/not available to your children/);
    expect(signedUrlMock).not.toHaveBeenCalled();
  });

  it('returns the parent’s children with numeric class IDs and class names', async () => {
    createClientMock.mockResolvedValue(
      createSupabaseMock({
        children: [
          {
            id: 'child-1',
            parent_id: 'parent-1',
            first_name: 'Ari',
            last_name: 'Example',
            class_id: '7',
            classes: { name: 'Class 1' },
          },
        ],
      }).client
    );

    const result = await getMyChildrenForLearning();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.children).toEqual([
        {
          id: 'child-1',
          first_name: 'Ari',
          last_name: 'Example',
          class_id: 7,
          class_name: 'Class 1',
        },
      ]);
    }
  });
});
