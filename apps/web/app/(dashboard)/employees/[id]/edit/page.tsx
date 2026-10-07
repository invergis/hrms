"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

// Editing happens section by section on the profile now. Old links to
// /employees/:id/edit land on the profile's Personal details tab.
export default function EditEmployeeRedirect() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => { router.replace(`/employees/${id}?tab=personal`); }, [id, router]);
  return <div className="py-12 text-center text-muted">Opening profile…</div>;
}
