import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Search } from 'lucide-react';
import type { WikiArticle } from '../types/atlas';
import { normalizeArabic } from '../data/arabicTranslations';
import { formatNumber } from '../data/countries';

interface WikiChaptersReaderProps {
  article: WikiArticle | null;
  loading: boolean;
  subjectLabel: string;
}

export function WikiChaptersReader({ article, loading, subjectLabel }: WikiChaptersReaderProps) {
  const [filterQuery, setFilterQuery] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  const filteredSections = useMemo(() => {
    if (!article) return [];
    const q = normalizeArabic(filterQuery);
    if (!q) return article.sections;
    return article.sections.filter((sec) => {
      if (normalizeArabic(sec.title).includes(q)) return true;
      if (sec.paragraphs.some((p) => normalizeArabic(p).includes(q))) return true;
      return sec.subsections.some(
        (sub) =>
          normalizeArabic(sub.title).includes(q) ||
          sub.paragraphs.some((p) => normalizeArabic(p).includes(q)),
      );
    });
  }, [article, filterQuery]);

  const toggleSection = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allCollapsed = Boolean(
    article && article.sections.length > 0 && collapsedIds.size === article.sections.length,
  );

  const toggleAll = () => {
    if (!article) return;
    if (allCollapsed) {
      setCollapsedIds(new Set());
    } else {
      setCollapsedIds(new Set(article.sections.map((s) => s.id)));
    }
  };

  if (loading) {
    return (
      <section className="py-8 space-y-5" aria-busy="true">
        <div className="flex items-center justify-between border-b border-[#e2ddd2] dark:border-slate-800 pb-3">
          <div className="h-5 w-48 bg-[#ebe6dc] dark:bg-slate-800 animate-pulse" />
          <div className="h-4 w-24 bg-[#ebe6dc] dark:bg-slate-800 animate-pulse" />
        </div>
        <div className="space-y-3">
          <div className="h-4 w-full bg-[#f1eee7] dark:bg-slate-800/70 animate-pulse" />
          <div className="h-4 w-[94%] bg-[#f1eee7] dark:bg-slate-800/70 animate-pulse" />
          <div className="h-4 w-[88%] bg-[#f1eee7] dark:bg-slate-800/70 animate-pulse" />
          <div className="h-4 w-[76%] bg-[#f1eee7] dark:bg-slate-800/70 animate-pulse" />
        </div>
        <p className="text-xs text-[#766e64] dark:text-slate-400">
          جارٍ تحميل المقالة الموسوعية الكاملة لـ «{subjectLabel}»...
        </p>
      </section>
    );
  }

  if (!article) {
    return (
      <section className="border-t border-[#e2ddd2] dark:border-slate-800 py-8 text-sm text-[#5a544c] dark:text-slate-400 leading-relaxed">
        تم عرض البطاقة المرجعية والتحليلية الكاملة لـ «{subjectLabel}» أعلاه. تعذر الاتصال في هذه اللحظة بالموسوعة العربية الحية لجلب الفصول التفصيلية الإضافية.
      </section>
    );
  }

  const readMinutes = Math.max(1, Math.round(article.totalWords / 190));

  return (
    <section className="pt-2">
      {/* Editorial Article Meta Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e2ddd2] dark:border-slate-800 pb-4 mb-8">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1a1816] dark:text-slate-50">
            الدراسة الموسوعية المعمقة
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#766e64] dark:text-slate-400 tabular-nums">
            <span>{article.sections.length} فصلاً موسوعياً</span>
            <span aria-hidden="true">·</span>
            <span>نحو {formatNumber(article.totalWords)} كلمة</span>
            <span aria-hidden="true">·</span>
            <span>وقت القراءة الكاملة: {readMinutes} دقيقة</span>
          </div>
        </div>

        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1b3b6f] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
        >
          <span>المصدر: ويكيبيديا العربية</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Introductory Monograph Paragraphs */}
      {article.introParagraphs.length > 0 && (
        <div className="encyclopedia-prose text-[#23201d] dark:text-slate-200 max-w-[72ch] mb-10">
          {article.introParagraphs.map((para, idx) => (
            <p
              key={idx}
              className={idx === 0 ? 'text-[1.08rem] leading-[2] font-normal' : ''}
            >
              {para}
            </p>
          ))}
        </div>
      )}

      {/* Search & Expand/Collapse Controls inside deep article */}
      {article.sections.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-y border-[#e2ddd2] dark:border-slate-800 py-3 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#766e64] dark:text-slate-400" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="ابحث داخل فصول المقالة (مثل: التاريخ، المناخ، الاقتصاد)..."
              className="w-full border border-[#dcd6c8] dark:border-slate-700 bg-white dark:bg-[#131b26] py-2 pr-9 pl-3 text-sm text-[#1a1816] dark:text-slate-100 placeholder:text-[#766e64] dark:placeholder:text-slate-500 focus:border-[#1b3b6f] dark:focus:border-sky-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={toggleAll}
            className="text-xs font-medium text-[#1b3b6f] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {allCollapsed ? 'توسيع جميع الفصول' : 'طي جميع الفصول'}
          </button>
        </div>
      )}

      {/* Full Chapter List */}
      {filteredSections.length === 0 && filterQuery.trim() ? (
        <div className="py-10 text-center text-sm text-[#5a544c] dark:text-slate-400">
          لم يُعثر على فصول تتضمن «{filterQuery}».
        </div>
      ) : (
        <div className="divide-y divide-[#e2ddd2] dark:divide-slate-800">
          {filteredSections.map((sec, idx) => {
            const isCollapsed = collapsedIds.has(sec.id) && !filterQuery.trim();
            return (
              <article key={sec.id} id={sec.id} className="scroll-mt-24 py-7 first:pt-2">
                <button
                  type="button"
                  onClick={() => toggleSection(sec.id)}
                  className="group flex w-full items-start justify-between gap-4 text-right"
                  aria-expanded={!isCollapsed}
                >
                  <div>
                    <div className="flex items-baseline gap-3">
                      <span className="text-xs font-medium text-[#8c6239] dark:text-amber-400/90 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#1a1816] dark:text-slate-50 group-hover:text-[#1b3b6f] dark:group-hover:text-sky-300 transition-colors">
                        {sec.title}
                      </h3>
                    </div>
                    <div className="mt-1 mr-7 text-xs text-[#766e64] dark:text-slate-400 tabular-nums">
                      <span>{formatNumber(sec.wordCount)} كلمة</span>
                      {sec.subsections.length > 0 && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{sec.subsections.length} مباحث فرعية</span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="mt-1 shrink-0 text-[#766e64] dark:text-slate-400">
                    {isCollapsed ? (
                      <ChevronDown className="h-5 w-5" />
                    ) : (
                      <ChevronUp className="h-5 w-5" />
                    )}
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="encyclopedia-prose mt-5 max-w-[72ch] text-[#282421] dark:text-slate-200">
                    {sec.paragraphs.map((p, pIdx) => (
                      <p key={pIdx}>{p}</p>
                    ))}

                    {sec.subsections.map((sub) => (
                      <div key={sub.id} id={sub.id} className="scroll-mt-24 pt-3">
                        <h4 className="font-serif text-lg font-bold text-[#1b3b6f] dark:text-sky-300 mb-3">
                          {sub.title}
                        </h4>
                        {sub.paragraphs.map((sp, spIdx) => (
                          <p key={spIdx}>{sp}</p>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
