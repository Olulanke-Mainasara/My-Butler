import { BrandProfile } from "@/types/system-types/BrandProfile";
import { CustomerProfile } from "@/types/system-types/CustomerProfile";
import React from "react";

const customerProfileContext = React.createContext<
  CustomerProfile | null | undefined
>(null);
export const useCustomerProfile = () =>
  React.useContext(customerProfileContext);

const brandProfileContext = React.createContext<
  BrandProfile | null | undefined
>(null);
export const useBrandProfile = () => React.useContext(brandProfileContext);

// Both providers are always rendered. Choosing one based on the session
// swapped the component type at this position once auth resolved, which made
// React unmount and remount the entire app below it. Only the profile that
// matches the user's role is ever fetched, so the other one stays empty.
const UserProvider = ({
  children,
  customerProfile,
  brandProfile,
}: {
  children: React.ReactNode;
  customerProfile: CustomerProfile | null | undefined;
  brandProfile: BrandProfile | null | undefined;
}) => {
  return (
    <customerProfileContext.Provider value={customerProfile}>
      <brandProfileContext.Provider value={brandProfile}>
        {children}
      </brandProfileContext.Provider>
    </customerProfileContext.Provider>
  );
};

export default UserProvider;
