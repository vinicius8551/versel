import { Link, useLocation } from "react-router-dom";
import { Calendar, Users, FileText, Bell, BarChart3, Clock, RefreshCw, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import logo from "@/assets/logo.png";
import ContactButton from "./ContactButton";

const navigation = [
  { name: "Dashboard", href: "/", icon: BarChart3 },
  { name: "Calendário", href: "/calendario", icon: Calendar },
  { name: "Escalas", href: "/escalas", icon: Clock },
  { name: "Substituições", href: "/substituicoes", icon: RefreshCw },
  { name: "Profissionais", href: "/profissionais", icon: Users },
  { name: "Relatórios", href: "/relatorios", icon: TrendingUp },
  { name: "Auditoria", href: "/auditoria", icon: FileText },
  { name: "Notificações", href: "/notificacoes", icon: Bell },
];

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gradient-soft">
      <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50 shadow-elegant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <img src={logo} alt="TurnoFácil" className="h-10 w-10" />
                <span className="ml-3 text-xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                  TurnoFácil
                </span>
              </div>
              <div className="hidden sm:ml-8 sm:flex sm:space-x-2">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      className={cn(
                        "inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all",
                        isActive
                          ? "bg-gradient-primary text-white shadow-glow"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted"
                      )}
                    >
                      <Icon className="mr-2 h-4 w-4" />
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
      <ContactButton />
    </div>
  );
}
