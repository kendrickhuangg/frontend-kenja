import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Providers from "@/components/Providers";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  
  return (
    <html>
      <body>
        <Providers>
        <Header />
        {/* kasih spacing biar konten gak ketutup header */}
        <main className="main-content" style={{ paddingTop: "82px" }}>
          {children}
        </main>
        <style>{`@media(max-width:768px){.main-content{padding-top:62px!important}}`}</style>
        <Footer />
        </Providers>
      </body>
    </html>
  );
}