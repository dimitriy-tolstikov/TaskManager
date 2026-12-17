import { redirect } from "next/navigation";

import { TasksApp } from "@/components/tasks/TasksApp";
import { getSession } from "@/lib/auth";
import { getUserProfile } from "@/lib/services/userService";

export default async function HomePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  const profile = await getUserProfile(session.userId);

  return <TasksApp userEmail={session.email} initialTheme={profile?.theme} />;
}
