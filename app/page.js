import { isLoggedIn } from "@/lib/auth";
import Login from "./Login";
import TaskApp from "./TaskApp";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await isLoggedIn())) return <Login />;
  return <TaskApp vapidKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ""} />;
}
