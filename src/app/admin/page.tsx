import type { Metadata } from "next";
import AdminDashboard from "@/components/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin Demo — Akash Medicals, Gorakhpur",
  description:
    "Frontend demonstration admin dashboard for managing sample medicine stock, CSV/Excel uploads, drug licence fields, and printable A5 QR standees.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
