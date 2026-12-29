import "@/app/landing.css";
import { PLANOS, reais, type PlanoId } from "@/lib/planos";

export default function Planos() {
  return (
    <div className="lp-grade">
      {(Object.keys(PLANOS) as PlanoId[]).map((id) => {
        const p = PLANOS[id];
        const destaque = id === "essencial";
        return (
          <div key={id} className={destaque ? "lp-card lp-destaque" : "lp-card"}>
            <b>{p.nome}</b>
            <div className="lp-preco">{reais(p.centavos)}</div>
            <p>Pagamento único</p>
            <p>
              ✓ {p.instalacoes} {p.instalacoes > 1 ? "instalações" : "instalação"}<br />
              ✓ Acesso por {p.dias} dias<br />
              ✓ {p.suporteDia} perguntas ao suporte por dia
            </p>
            <a className={destaque ? "lp-btn" : "lp-btn lp-sec"} href={`/comprar?plano=${id}`}>Quero este</a>
          </div>
        );
      })}
    </div>
  );
}
