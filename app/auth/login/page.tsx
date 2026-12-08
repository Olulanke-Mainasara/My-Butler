import { LoginForm } from "./login-form";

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
    <div className="flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm md:max-w-5xl">
        <LoginForm emailConfirmed={confirmed === "1"} />
      </div>
    </div>
  );
}
