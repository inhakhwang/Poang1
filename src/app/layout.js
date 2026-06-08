import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import "@/components/ui/ui.css";
import Nav from "@/components/ui/Nav";

// 한글 가독성에 최적화된 산세리프 폰트 (빌드 시 자체 호스팅 → 오프라인에서도 동작)
const notoSansKR = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-noto-sans-kr",
});

export const metadata = {
  title: "간편 세금계산서",
  description: "크고 단순한 화면으로 전자세금계산서를 쉽게 발행합니다.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko" className={notoSansKR.variable}>
      <body>
        <Nav />
        <main>{children}</main>
      </body>
    </html>
  );
}
