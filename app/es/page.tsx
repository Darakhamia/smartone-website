import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-meta-server";
import { pageSeo } from "@/lib/seo";
import { StubPage } from "@/components/stub-page";
import { getActiveLang } from "@/lib/country-server";
import { tr } from "@/lib/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await pageMetadata("spain")), ...pageSeo("/es") };
}

/* Deadline-driven lead-gen page (Segment B) – full version to come. */
export default async function SpainPage() {
  const lang = await getActiveLang();
  const c = tr(
    lang,
    {
      eyebrow: "Spain · Verifactu",
      title: "Ready for Verifactu.",
      description: "SmartOne is ready for Verifactu – a fiscal device with card payments in one box. Talk to us.",
    },
    {
      eyebrow: "España · Verifactu",
      title: "Preparado para Verifactu.",
      description: "SmartOne está preparado para Verifactu: un dispositivo fiscal con pagos con tarjeta en una sola caja. Habla con nosotros.",
    },
    {
      eyebrow: "Іспанія · Verifactu",
      title: "Готовий до Verifactu.",
      description: "SmartOne готовий до Verifactu – фіскальний пристрій і оплата карткою в одному корпусі. Зв’яжіться з нами.",
    },
    {
      eyebrow: "Испания · Verifactu",
      title: "Готов к Verifactu.",
      description: "SmartOne готов к Verifactu – фискальное устройство и оплата картой в одном корпусе. Свяжитесь с нами.",
    },
  );
  return <StubPage eyebrow={c.eyebrow} title={c.title} description={c.description} />;
}
