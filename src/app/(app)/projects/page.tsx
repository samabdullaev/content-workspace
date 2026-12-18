import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/login/actions";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PROJECT_TYPE_LABELS } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { CreateProjectForm } from "./create-project-form";

export default function ProjectsPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-8">
      <header className="flex items-center justify-between">
        <Link href="/projects" aria-label="Your projects">
          <Logo />
        </Link>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">
            Sign out
          </Button>
        </form>
      </header>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Your projects</h1>
        <p className="text-muted-foreground">
          One project per brand: your personal brand, your startup, your community.
        </p>
      </div>

      <CreateProjectForm />

      <Suspense fallback={<ProjectListSkeleton />}>
        <ProjectList />
      </Suspense>
    </div>
  );
}

async function ProjectList() {
  const supabase = await createClient();
  const { data: projects, error } = await supabase
    .from("projects")
    .select("id, name, type, created_at")
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);

  if (projects.length === 0) {
    return <p className="text-muted-foreground">No projects yet. Create your first one above.</p>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {projects.map((project) => (
        <Link key={project.id} href={`/projects/${project.id}/plan`}>
          <Card className="transition-colors hover:bg-muted/50">
            <CardHeader>
              <CardTitle>{project.name}</CardTitle>
              <CardDescription>
                <Badge variant="secondary">{PROJECT_TYPE_LABELS[project.type]}</Badge>
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      ))}
    </div>
  );
}

function ProjectListSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
    </div>
  );
}
