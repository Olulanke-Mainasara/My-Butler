import { SignupForm } from "./signup-form";
import AuthSplitLayout from "@/components/Custom-UI/Auth/AuthSplitLayout";
import SignupImage from "@/public/Photos/auth/signup.jpg";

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
    <AuthSplitLayout
      image={SignupImage}
      imageAlt="Two women in indigo adire outfits in a leafy courtyard"
      wide
    >
      <SignupForm initialRole={initialRole} />
    </AuthSplitLayout>
  );
}
