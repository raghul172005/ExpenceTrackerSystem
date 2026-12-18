import "./globals.css";

export const metadata = {
  title: "Expense Tracker | Authentication",
  description:
    "Mobile-responsive authentication for the Expense Tracker application.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-[#EEF3FA] text-[#111827] antialiased">
        {children}
      </body>
    </html>
  );
}
