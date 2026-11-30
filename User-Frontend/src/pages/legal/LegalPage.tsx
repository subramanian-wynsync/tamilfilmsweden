import { useEffect } from "react";

export type LegalSection = { title: string; paragraphs?: string[]; bullets?: string[]; after?: string[] };

interface Props {
  title: string;
  lastUpdated: string;
  intro?: string[];
  sections: LegalSection[];
}

const LegalPage = ({ title, lastUpdated, intro = [], sections }: Props) => {
  useEffect(() => {
    document.title = `${title} | Sweden Tamil Film`;
  }, [title]);

  return (
    <div className="bg-white text-gray-800">
      <div className="container mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900">{title}</h1>
        <p className="mt-2 text-sm text-gray-500">
          Sweden Tamil Film · www.tamilfilm.se · tamilfilmsweden@gmail.com · Last updated: {lastUpdated}
        </p>
        {intro.map((p) => (
          <p key={p} className="mt-4 leading-relaxed">{p}</p>
        ))}
        {sections.map((s) => (
          <section key={s.title} className="mt-8">
            <h2 className="text-xl font-semibold text-gray-900">{s.title}</h2>
            {s.paragraphs?.map((p) => (
              <p key={p} className="mt-3 leading-relaxed">{p}</p>
            ))}
            {s.bullets && (
              <ul className="mt-3 list-disc pl-6 space-y-1.5">
                {s.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
            {s.after?.map((p) => (
              <p key={p} className="mt-3 leading-relaxed">{p}</p>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
};

export default LegalPage;
