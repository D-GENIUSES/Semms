"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminPageHeader } from "./shared";
import { NativeSelect } from "@/components/ui/input";
import { useEditorialContext } from "./editorial-data";
import { MaterialUploadPage } from "@/components/materials/material-upload-page";
import ContentImportTool from "./content-import-tool";
import { CourseBundleImport } from "./course-bundle-import";
import { ReteachList } from "./reteach-list";

const methods = [
  { id: "files", label: "Files" },
  { id: "structured", label: "Lessons and questions" },
  { id: "bundle", label: "Course bundle" },
  { id: "again", label: "Rewrite past uploads" },
] as const;

export function AdminImports() {
  const p = useSearchParams();
  const router = useRouter();
  const context = useEditorialContext();
  const course = p.get("course") ?? "";
  const method = methods.find((item) => item.id === p.get("method"))?.id ?? "files";
  return (
    <div className="admin-stack">
      <AdminPageHeader
        title="Uploads"
        description="Every way to add course content is here. It is all saved as drafts for review."
      />
      <label className="max-w-md">
        Course
        <NativeSelect
          value={course}
          onChange={(e) => {
            const q = new URLSearchParams(p.toString());
            q.set("course", e.target.value);
            router.push("/admin/import?" + q.toString());
          }}
        >
          <option value="">Choose a course</option>
          {context.data?.courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} · {c.title}
            </option>
          ))}
        </NativeSelect>
      </label>
      <nav className="admin-tabs" aria-label="What to upload">
        {methods.map((item) => (
          <Link
            key={item.id}
            aria-current={item.id === method ? "page" : undefined}
            href={`/admin/import?course=${course}&method=${item.id}`}
          >
            {item.label}
          </Link>
        ))}
        <Link href="/admin/past-questions">Past papers</Link>
      </nav>
      {method === "structured" ? (
        <ContentImportTool />
      ) : method === "bundle" ? (
        <CourseBundleImport />
      ) : method === "again" ? (
        <ReteachList />
      ) : (
        <MaterialUploadPage
          key={course}
          workspace="admin"
          backHref={
            course ? `/admin/courses?course=${course}` : "/admin/courses"
          }
          backLabel="Back to courses"
          initialCourseId={course}
        />
      )}
      <Link
        className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-brand-primary"
        href={`/admin/review?status=draft&course=${course}`}
      >
        Continue to the review queue
      </Link>
    </div>
  );
}
