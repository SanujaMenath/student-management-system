
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

const courses = [
  {
    id: 'english',
    courseName: "English",
    color: 'bg-[#0C4A35]',
    class: "Bright Beginers"
  },
  {
    id: 'mathematics',
    courseName: "Mathematics",
    color: 'bg-[#D28A20]',
    class: "Bright Beginers"
  },
  {
    id: 'environment',
    courseName: "Environmental Studies",
    color: 'bg-[#4E7D9A]',
    class: "Bright Beginers"
  },
  {
    id: 'general-knowledge',
    courseName: "General Knowledge",
    color: 'bg-[#A03C3C]',
    class: "Bright Beginers"
  },
  {
    id: 'art-and-craft',
    courseName: "Art and Craft",
    color: 'bg-[#7D4E9A]',
    class: "Bright Beginers"
  }
];

export default function LearningManagementPage() {
  return (
    <div className="space-y-6 font-sans text-[#374151]">

      {/* Page Heading */}
      <div>
        <h2 className="text-3xl font-semibold text-[#082F27] tracking-tight">
          Learning management
        </h2>
        <p className="mt-1 text-[14px] text-[#6B7280]">
          Follow your child&apos;s learning journey.
        </p>
      </div>

      {/* Course List */}
      <section className="space-y-4">

        <div className="flex items-center justify-between">

          <span className="rounded-full bg-[#F5F8F7] border border-[#D8E4DF] px-3 py-1.5 text-[12px] font-medium text-[#187055]">
            {courses.length} Courses
          </span>
        </div>

        <div className="space-y-4">
          {courses.map((course) => (
            <Link
              key={course.id}
              href={`/parent/learning-management/${course.id}`}
              className="group flex items-center gap-4 rounded-[16px] border border-[#D8E4DF] bg-white p-5 transition-colors hover:border-[#B8D3C8]"
            >

              {/* Color Indicator */}
              <div className={`h-14 w-1.5 shrink-0 rounded-full ${course.color}`} />

              {/* Course Information */}
              <div className="min-w-0 flex-1">

                

                <h4 className="mt-1 text-[16px] font-semibold text-[#111827]">
                  {course.courseName}
                </h4>


                <p className="mt-1.5 text-[12px] sm:text-[14px] font-normal text-[#6B7280]">
                  {course.class}
                </p>

              </div>

              {/* View Course */}
              <div className="flex shrink-0 items-center gap-2 text-[#187055]">
                <span className="hidden text-[14px] font-semibold sm:block">
                  View course
                </span>
                <ChevronRight className="h-5 w-5 transition group-hover:translate-x-1" />
              </div>

            </Link>
          ))}
        </div>

      </section>
    </div>
  );
}
