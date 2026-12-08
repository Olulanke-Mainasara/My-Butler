import { SignupForm } from "./signup-form";

// /auth/signup?account=brand opens on the Brand tab (used by the homepage's
// "Start selling on Drape" buttons).
export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ account?: string | string[] }>;
}) {
  const { account } = await searchParams;
  const initialRole = account === "brand" ? "brand" : "customer";
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 xl:p-10">
      <div className="w-full max-w-sm md:max-w-6xl max-h-[80dvh] md:max-h-[70vh] overflow-scroll xl:max-h-[85dvh]">
        <SignupForm initialRole={initialRole} />
      </div>
    </div>
  );
}
