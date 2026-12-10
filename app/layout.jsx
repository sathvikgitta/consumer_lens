import "./globals.css";

export const metadata = {
  title: "ConsumerLens — 100-agent meaning-making simulator",
  description:
    "Paste a webpage link and watch 100 simulated consumers — students, old-age people, low-literacy users, herd-driven buyers, first-time smartphone users and more — evaluate it through bounded-rationality lenses and construct what it means to them.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
