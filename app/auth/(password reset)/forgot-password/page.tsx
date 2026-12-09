import { ResetPasswordForm } from "./reset-password-form";
import AuthSplitLayout from "@/components/Custom-UI/Auth/AuthSplitLayout";
import PasswordImage from "@/public/Photos/auth/password.jpg";

export default function ResetPage() {
  return (
    <AuthSplitLayout
      image={PasswordImage}
      imageAlt="A woman in a kente outfit and headwrap seated against a stone wall"
    >
      <ResetPasswordForm />
    </AuthSplitLayout>
  );
}
