import { LoginForm } from "./login-form";
import AuthSplitLayout from "@/components/Custom-UI/Auth/AuthSplitLayout";
import LoginImage from "@/public/Photos/auth/login.jpg";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // Set by /auth/confirm when a confirmation link was opened somewhere the
  // session couldn't be created (another browser or device): the email is
  // confirmed, the person just needs to log in.
  const { confirmed } = await searchParams;

  return (
    <AuthSplitLayout
      image={LoginImage}
      imageAlt="A smiling woman in a printed vest and white shirt against a red wall"
    >
      <LoginForm emailConfirmed={confirmed === "1"} />
    </AuthSplitLayout>
  );
}
