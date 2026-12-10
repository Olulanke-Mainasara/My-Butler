import { ResetPasswordForm } from "./reset-password-form";
import AuthSplitLayout from "@/components/Custom-UI/Auth/AuthSplitLayout";
import PasswordImage from "@/public/Photos/auth/password.jpg";

export default function ResetPage() {
  return (
    <AuthSplitLayout
      image={PasswordImage}
      imageAlt="A man in an orange and green dashiki seated on a stone balustrade"
    >
      <ResetPasswordForm />
    </AuthSplitLayout>
  );
}
