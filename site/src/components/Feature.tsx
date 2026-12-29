import { useEffect, useState } from 'react';
import type { Language } from '../../../schemas/archive';
import { base, href } from '../lib/i18n';
import chip from '../assets/chip-1536.webp?url';
import small from '../assets/chip-768.webp?url';
import Icon from './Icon';

type Props = {
  projects: { id: string; name: string; intro: string; labels: string[] }[];
  lang: Language;
};

export default function Feature({ projects, lang }: Props) {
  const [index, select] = useState(0);
  useEffect(() => {
    const restore = () => {
      const id = new URL(location.href).searchParams.get('feature');
      select(Math.max(0, projects.findIndex((p) => p.id === id)));
    };
    restore();
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [projects]);
  const item = projects[index];
  function choose(i: number) {
    select(i);
    const url = new URL(location.href);
    if (i === 0) url.searchParams.delete('feature');
    else url.searchParams.set('feature', projects[i].id);
    history.replaceState(null, '', url);
    window.dispatchEvent(new Event('archivechange'));
  }
  const zh = lang !== 'en';
  const digits = (n: number) => String(n).padStart(2, '0');
  function move(step: number) {
    choose((index + step + projects.length) % projects.length);
  }
  const illustrated = index === 0;
  return (
    <section className="feature" data-project={item.id} aria-label={({ zh: '精选档案', 'zh-tw': '精選檔案', en: 'Featured projects', ja: '注目のプロジェクト' })[lang]}>
      <img className="cover-art" key={item.id}
        src={illustrated ? chip : base + '/illustrations/' + item.id + '.svg'}
        srcSet={illustrated ? small + ' 768w, ' + chip + ' 1536w' : undefined}
        sizes={illustrated ? '(max-width: 900px) 100vw, 770px' : undefined}
        width={illustrated ? 1536 : 640} height={illustrated ? 1024 : 422}
        fetchPriority={illustrated ? 'high' : 'auto'} loading={illustrated ? 'eager' : 'lazy'} alt="" />
      <div className="feature-label">
        <b>{({ zh: '精选档案', 'zh-tw': '精選檔案', en: 'Featured archive', ja: '注目のプロジェクト' })[lang]}</b>
        <span>{illustrated ? (({ zh: 'AI 概念图', 'zh-tw': 'AI 概念圖', en: 'AI illustration', ja: 'AI によるイメージ図' })[lang]) : (({ zh: '概念图', 'zh-tw': '概念圖', en: 'Illustration', ja: 'イメージ図' })[lang])}</span>
        {projects.length > 1 && (
          <details className="serial interactive"
            onBlur={e=>{ if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open=false; }}
            onKeyDown={e=>{
              if (e.key === 'Escape') {
                e.currentTarget.open=false;
                e.currentTarget.querySelector('summary')?.focus();
              }
            }}>
            <summary aria-label={({ zh: '选择精选项目', 'zh-tw': '選擇精選專案', en: 'Choose featured project', ja: '注目のプロジェクトを選択' })[lang]}>{digits(index + 1)} / {digits(projects.length)}</summary>
            <div className="indicators">
              {projects.map((project,i)=>
                <button key={project.id} type="button" aria-pressed={i===index} onClick={e=>{
                  const menu=e.currentTarget.closest('details')!;
                  choose(i);
                  menu.open=false;
                  menu.querySelector('summary')?.focus();
                }}>{digits(i+1)}　{project.name}</button>)}
            </div>
          </details>
        )}
      </div>
      <div aria-live="polite" aria-atomic="true" className="feature-story">
        <div className="feature-spec">{item.labels.join('　 /　 ')}</div>
        <h1>{item.name}</h1>
        <p>{item.intro}</p>
      </div>
      <div className="feature-actions">
        <a className="primary" href={href(lang, 'wiki/' + item.id)}>
          {({ zh: '阅读档案', 'zh-tw': '閱讀檔案', en: 'Read profile', ja: '詳細を読む' })[lang]} <Icon name="arrow" />
        </a>
        <a className="secondary" href={href(lang, 'timeline') + '?project=' + item.id}>
          <Icon name="clock" size={16} /> {lang === 'ja' ? '年表を見る' : zh ? (lang === 'zh-tw' ? '專案歷程' : '项目历程') : <span><span className="long">Project </span>Timeline</span>}
        </a>
      </div>
      {projects.length > 1 && (
        <div className="switcher" onKeyDown={event=>{
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            move(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}>
          <button type="button" onClick={() => move(-1)} aria-label={({ zh: '上一个项目', 'zh-tw': '上一個專案', en: 'Previous project', ja: '前のプロジェクト' })[lang]}>
            <Icon name="prev" size={16} />
          </button>
          <button type="button" onClick={() => move(1)} aria-label={({ zh: '下一个项目', 'zh-tw': '下一個專案', en: 'Next project', ja: '次のプロジェクト' })[lang]}>
            <Icon name="next" size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
