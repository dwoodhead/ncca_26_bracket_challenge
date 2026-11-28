import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase";
import { NewPasswordForm } from "@/components/AuthForms";

export default async function PasswordPage() {
  if (!(await currentUser())) redirect("/login");
  return (
    <section className="narrow">
      <h1>Set a new password</h1>
      <NewPasswordForm />
    </section>
  );
}
