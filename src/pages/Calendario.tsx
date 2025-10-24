import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar as CalendarIcon } from "lucide-react";
import { format, startOfWeek, endOfWeek, eachDayOfInterval, addWeeks, subWeeks } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Calendario() {
  const [currentDate, setCurrentDate] = useState(new Date());

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 0 });
  const daysOfWeek = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const { data: escalas } = useQuery({
    queryKey: ["escalas", weekStart, weekEnd],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("escalas")
        .select(`
          id,
          status,
          plantoes (
            id,
            data,
            hora_inicio,
            hora_fim,
            id_funcao,
            id_local
          ),
          profissionais (
            id,
            nome,
            cargo
          )
        `)
        .gte("plantoes.data", format(weekStart, "yyyy-MM-dd"))
        .lte("plantoes.data", format(weekEnd, "yyyy-MM-dd"))
        .order("plantoes.data");
      
      if (error) throw error;
      return data || [];
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ativo":
        return "bg-success/10 text-success border-success";
      case "pendente":
        return "bg-warning/10 text-warning border-warning";
      case "cancelado":
        return "bg-destructive/10 text-destructive border-destructive";
      default:
        return "bg-muted/10 text-muted-foreground border-muted";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            Calendário
          </h1>
          <p className="text-muted-foreground mt-2">
            Visualização semanal dos plantões
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentDate(subWeeks(currentDate, 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            onClick={() => setCurrentDate(new Date())}
          >
            Hoje
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentDate(addWeeks(currentDate, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card className="bg-card border-border/50 shadow-elegant">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-primary" />
            {format(weekStart, "d 'de' MMMM", { locale: ptBR })} - {format(weekEnd, "d 'de' MMMM 'de' yyyy", { locale: ptBR })}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {daysOfWeek.map((day) => {
              const dayEscalas = escalas?.filter(
                (escala) => escala.plantoes?.data === format(day, "yyyy-MM-dd")
              );

              return (
                <div
                  key={day.toISOString()}
                  className="border border-border rounded-lg p-3 min-h-[200px] bg-gradient-card"
                >
                  <div className="font-semibold text-sm mb-3 text-center">
                    <div>{format(day, "EEE", { locale: ptBR })}</div>
                    <div className="text-2xl font-bold text-primary mt-1">
                      {format(day, "d")}
                    </div>
                  </div>
                  <div className="space-y-2">
                    {dayEscalas && dayEscalas.length > 0 ? (
                      dayEscalas.map((escala) => (
                        <div
                          key={escala.id}
                          className="p-2 rounded-md bg-card border border-border/50 hover:shadow-md transition-shadow"
                        >
                          <Badge
                            variant="outline"
                            className={`text-xs mb-1 ${getStatusColor(escala.status)}`}
                          >
                            {escala.status}
                          </Badge>
                          <div className="text-xs font-medium truncate">
                            {escala.profissionais?.nome}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {escala.plantoes?.hora_inicio} - {escala.plantoes?.hora_fim}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-xs text-center text-muted-foreground py-4">
                        Sem plantões
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
