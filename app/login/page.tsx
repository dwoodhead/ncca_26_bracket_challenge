import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase";
import { LoginForms } from "@/components/AuthForms";

export default async function LoginPage() {
  if (await currentUser()) redirect("/bracket");
  return (
    <section className="narrow">
      <h1>Sign in</h1>
      <LoginForms />
    </section>
  );
}
