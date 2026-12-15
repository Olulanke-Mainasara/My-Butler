import React from "react";
import DashboardPage from "./dashboard";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your sales, orders and products on Drape.",
};

const Dashboard = () => {
  return <DashboardPage />;
};

export default Dashboard;
