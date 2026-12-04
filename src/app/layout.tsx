"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Google_Sans_Flex } from "next/font/google";
import "@flaticon/flaticon-uicons/css/regular/rounded.css";
import "@flaticon/flaticon-uicons/css/bold/rounded.css";
import "@flaticon/flaticon-uicons/css/solid/rounded.css";
import "@flaticon/flaticon-uicons/css/solid/straight.css";
import "./globals.css";
import Link from "next/link";

import {
  IconLayoutDashboard,
  IconLayoutDashboardFilled,
  IconChartDots,
  IconChartDotsFilled,
  IconShieldCheck,
  IconShieldCheckFilled,
  IconFileAlert,
  IconFileAlertFilled,
  IconClock,
  IconClockFilled,
  IconUser,
  IconUserFilled,
  IconSettings,
  IconSettingsFilled,
  IconLogout,
} from "@tabler/icons-react";

const googleSans = Google_Sans_Flex({
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
  variable: "--font-google-sans",
});

const PUBLIC_PATHS = ["/login", "/reportaloya"];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();
  const [verificado, setVerificado] = useState(false);

  const isPublic = PUBLIC_PATHS.includes(pathname);

  useEffect(() => {
    if (isPublic) {
      setVerificado(true);
      return;
    }

    let activo = true;
    fetch("/api/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!activo) return;
        if (data?.authenticated) {
          setVerificado(true);
        } else {
          setVerificado(false);
          router.replace("/login");
        }
      })
      .catch(() => {
        if (!activo) return;
        setVerificado(false);
        router.replace("/login");
      });

    return () => {
      activo = false;
    };
  }, [pathname, isPublic, router]);

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" }).catch(() => {});
    localStorage.removeItem("sesion_siren");
    setVerificado(false);
    router.push("/login");
    router.refresh();
  };

  if (!verificado && !isPublic) {
    return (
      <html lang="es" className={googleSans.variable}>
        <body className={`${googleSans.className} bg-[#F5F5F7]`}>
          <div className="flex h-screen items-center justify-center font-bold text-gray-500">
            Verificando sesión...
          </div>
        </body>
      </html>
    );
  }

  if (isPublic) {
    return (
      <html lang="es" className={googleSans.variable}>
        <head>
          <link rel="manifest" href="/manifest.json" />
          <meta name="theme-color" content="#111111" />
        </head>
        <body className={`${googleSans.className} bg-magic-bg text-magic-text`}>
          {children}
        </body>
      </html>
    );
  }

  const navLinkClass = (href: string) =>
    `flex items-center justify-center lg:justify-start gap-3 px-2.5 lg:px-3 py-2.5 rounded-xl transition-all ${
      pathname === href ? "bg-[#F5F5F7] font-semibold" : "font-medium hover:bg-gray-50"
    } text-black`;

  return (
    <html lang="es" className={googleSans.variable}>
      <body
        className={`${googleSans.className} bg-[#F5F5F7] text-black flex h-screen overflow-hidden p-3 md:p-4 gap-3 md:gap-4`}
      >
        {/* NAVBAR RESPONSIVE */}
        <aside className="w-16 lg:w-64 bg-white rounded-[2rem] flex flex-col py-6 lg:py-8 px-2.5 lg:px-4 h-full z-50 transition-all duration-300 shrink-0">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center justify-center lg:justify-start gap-3 mb-8 lg:mb-10 px-1 lg:px-2"
          >
            <div className="w-8 h-8 min-w-8 bg-black rounded-xl flex items-center justify-center text-white font-bold text-lg">
              S
            </div>
            <div className="hidden lg:block">
              <h1 className="text-xl font-bold tracking-tight text-black">SIREN</h1>
              <p className="text-[10px] text-gray-500 font-medium">Centro de Comando</p>
            </div>
          </Link>

          {/* Menú Principal */}
          <div className="mb-6 lg:mb-8">
            <p className="hidden lg:block text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-3 px-2">
              Principal
            </p>
            <nav className="space-y-1">
              <Link href="/" title="Dashboard" className={navLinkClass("/")}>
                <i
                  className={`fi ${
                    pathname === "/" ? "fi-sr-screen" : "fi-br-screen"
                  } text-[19px] leading-none flex items-center justify-center w-5 h-5`}
                />
                <span className="hidden lg:inline text-[15px]">Dashboard</span>
              </Link>

              <Link href="/simulador" title="Simulador" className={navLinkClass("/simulador")}>
                <i className="fi fi-br-chart-histogram text-[19px] leading-none flex items-center justify-center w-5 h-5" />
                <span className="hidden lg:inline text-[15px]">Simulador</span>
              </Link>

              <Link href="/protocolos" title="Protocolos" className={navLinkClass("/protocolos")}>
                <i
                  className={`fi ${
                    pathname === "/protocolos" ? "fi-sr-shield-check" : "fi-rr-shield-check"
                  } text-[19px] leading-none flex items-center justify-center w-5 h-5`}
                />
                <span className="hidden lg:inline text-[15px]">Protocolos</span>
              </Link>
            </nav>
          </div>

          {/* Menú Gestión */}
          <div className="mb-6 lg:mb-8">
            <p className="hidden lg:block text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-3 px-2">
              Gestión
            </p>
            <nav className="space-y-1">
              <Link href="/reportes" title="Reportes" className={navLinkClass("/reportes")}>
                <i
                  className={`fi ${
                    pathname === "/reportes" ? "fi-sr-document" : "fi-rr-document"
                  } text-[19px] leading-none flex items-center justify-center w-5 h-5`}
                />
                <span className="hidden lg:inline text-[15px]">Reportes</span>
              </Link>

              <Link href="/historico" title="Histórico" className={navLinkClass("/historico")}>
                <i
                  className={`fi ${
                    pathname === "/historico" ? "fi-sr-clock" : "fi-rr-clock"
                  } text-[19px] leading-none flex items-center justify-center w-5 h-5`}
                />
                <span className="hidden lg:inline text-[15px]">Histórico</span>
              </Link>

              <Link href="/usuario" title="Usuario" className={navLinkClass("/usuario")}>
                <i
                  className={`fi ${
                    pathname === "/usuario" ? "fi-sr-user" : "fi-rr-user"
                  } text-[19px] leading-none flex items-center justify-center w-5 h-5`}
                />
                <span className="hidden lg:inline text-[15px]">Usuario</span>
              </Link>
            </nav>
          </div>

          {/* Ajustes y Cerrar Sesión */}
          <div className="mt-auto pt-4 border-t border-gray-100 space-y-1">
            <Link href="/ajustes" title="Ajustes" className={navLinkClass("/ajustes")}>
              {pathname === "/ajustes" ? (
                <IconSettingsFilled size={20} />
              ) : (
                <IconSettings size={20} stroke={1.5} />
              )}
              <span className="hidden lg:inline text-[15px]">Ajustes</span>
            </Link>

            <button
              type="button"
              title="Cerrar Sesión"
              onClick={handleLogout}
              className="w-full flex items-center justify-center lg:justify-start gap-3 px-2.5 lg:px-3 py-2.5 hover:bg-red-50 rounded-xl transition-all text-black font-medium hover:text-[#EF4444] cursor-pointer"
            >
              <IconLogout size={20} stroke={1.5} />
              <span className="hidden lg:inline text-[15px]">Cerrar Sesión</span>
            </button>
          </div>
        </aside>

        <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
          {children}
        </div>
      </body>
    </html>
  );
}
