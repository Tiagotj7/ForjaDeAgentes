import "@/app/landing.css";
import Planos from "@/components/Planos";

export default function Landing() {
  return (
    <div className="lp">
      <div className="lp-topo">
        <img src="/logo.png" alt="Forja de Agentes" width="600" height="200" />
        <a className="lp-btn lp-sec" href="/login">Entrar</a>
      </div>

      <div className="lp-hero">
        <h1>Seu agente de IA no Telegram, <span>sem escrever código</span></h1>
        <p>Escolha o nome e o perfil, informe os dados e deixe a Forja instalar o Hermes Agent na sua VPS.</p>
        <div className="lp-acoes">
          <a className="lp-btn" href="#planos">Ver planos</a>
          <a className="lp-btn lp-sec" href="#como">Como funciona</a>
        </div>
        <small>Testado em VPS real. Projeto não oficial, sem vínculo com a Nous Research.</small>
      <div className="chat lp-chat" aria-label="Exemplo de conversa">
        <div className="quem"><div id="avatar">N</div><div><b>Nova</b><br /><small>Assistente pessoal</small></div></div>
        <p className="msg eu lp-m1">Oi! O que você faz?</p>
        <p className="lp-digitando" aria-hidden="true"><i></i><i></i><i></i></p>
        <p className="msg ele lp-m2">Sou Nova. Organizo seu dia e lembro seus compromissos.</p>
        <small>Exemplo ilustrativo.</small>
      </div>
      </div>

      <h2 id="como">Como funciona</h2>
      <div className="lp-grade">
        <div className="lp-card"><b>1. Monte seu agente</b><p>Cinco perfis prontos e editáveis: coordenadora, assistente, programador, servidor e pesquisador.</p></div>
        <div className="lp-card"><b>2. Conecte o Telegram</b><p>Informe seu ID e o token do bot. Só os IDs autorizados conversam com o agente.</p></div>
        <div className="lp-card"><b>3. Instalação automática</b><p>Informe os dados da VPS, confirme o código da OpenAI e receba o agente pronto.</p></div>
        <div className="lp-card"><b>Suporte com IA</b><p>Tire dúvidas sobre a instalação, os comandos e o seu agente a qualquer hora.</p></div>
      </div>

      <h2>O que você precisa ter</h2>
      <div className="lp-grade">
        <div className="lp-card"><b>Uma VPS nova</b><p>Ubuntu recomendado, com acesso root. Contratada à parte.</p></div>
        <div className="lp-card"><b>Acesso a um modelo de IA</b><p>Conta ChatGPT paga com Codex ou chave de API da OpenAI. Contratado à parte.</p></div>
        <div className="lp-card"><b>Telegram</b><p>Um bot criado no BotFather, em poucos minutos.</p></div>
      </div>

      <h2 id="planos">Planos</h2>
      <Planos />

      <h2>Perguntas frequentes</h2>
      <div className="lp-faq">
        <details><summary>Preciso saber programar?</summary><p>Não. Você preenche um formulário e a instalação é automática.</p></details>
        <details><summary>A senha da minha VPS fica salva?</summary><p>Não é salva, mas passa pelo servidor do site durante a instalação. Use uma VPS nova e troque a senha depois.</p></details>
        <details><summary>A VPS e o ChatGPT estão incluídos?</summary><p>Não. Os planos pagam o acesso à plataforma.</p></details>
        <details><summary>O agente para quando meu acesso vence?</summary><p>Não. Ele continua rodando na sua VPS.</p></details>
      </div>

      <footer>Hermes Agent é um projeto da Nous Research. A Forja de Agentes é independente.</footer>
    </div>
  );
}
