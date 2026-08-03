"use client";

import { TasksView } from "@/components/recruitment-extras";
import { RecruitmentTabs } from "@/components/recruitment-tabs";
import { PageHeader } from "@/components/ui";

export default function RecruitmentTasksPage() {
  return (
    <div>
      <PageHeader title="Tasks" subtitle="Follow-ups, calls, emails, and interview reminders." />
      <RecruitmentTabs />
      <TasksView />
    </div>
  );
}
