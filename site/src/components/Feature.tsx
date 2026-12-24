import { useEffect, useState } from 'react';
import type { Language, Project } from '../../../schemas/archive';
import { base, href } from '../lib/i18n';
import Icon from './Icon';

type Props = {
  projects: Project[];
  lang: Language;
};

export default function Feature({ projects, lang }: Props) {
  const [index, select] = useState(0);
  useEffect(() => {
    const initial = new URL(location.href).searchParams.get('feature');
    const found = projects.findIndex((p) => p.id === initial);
    if (found >= 0) select(found);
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
  const zh = lang === 'zh';
  const digits = (n: number) => String(n).padStart(2, '0');
  function move(step: number) {
    choose((index + step + projects.length) % projects.length);
  }
  return (
    <section className="feature" data-project={item.id} aria-label={zh ? '精选档案' : 'Featured projects'}>
      <div className="feature-copy">
        <div className="eyebrow">
          <Icon name="layers" size={17} /> {zh ? '精选档案' : 'Featured archive'}
          <span className="rule" />{' '}
          <span className="serial">
            {digits(index + 1)} / {digits(projects.length)}
          </span>
        </div>
        <div aria-live="polite" aria-atomic="true" className="feature-story">
          <h1>{item.name[lang]}</h1>
          <p>{item.intro[lang]}</p>
        </div>
        <div className="feature-actions">
          <a className="primary" href={href(lang, 'wiki/' + item.id)}>
            {zh ? '查看项目' : 'View project'} <Icon name="arrow" size={18} />
          </a>
          <a className="secondary" href={href(lang, 'timeline') + '?project=' + item.id}>
            <Icon name="clock" size={17} /> {zh ? '项目历程' : 'Project timeline'}
          </a>
        </div>
      </div>
      <div className="artwork">
        <img
          key={item.id}
          src={base + '/illustrations/' + item.id + '.svg'}
          width="640"
          height="422"
          fetchPriority="high"
          alt={item.name[lang] + (zh ? ' 芯片概念图' : ' chip illustration')}
        />
      </div>
      {projects.length > 1 && (
        <div className="switcher">
          <button type="button" onClick={() => move(-1)} aria-label={zh ? '上一个项目' : 'Previous project'}>
            <Icon name="prev" size={16} />
          </button>
          <button type="button" onClick={() => move(1)} aria-label={zh ? '下一个项目' : 'Next project'}>
            <Icon name="next" size={16} />
          </button>
          <div className="indicators">
            {projects.map((p, i) => (
              <button
                type="button"
                key={p.id}
                aria-label={p.name[lang]}
                aria-pressed={index === i}
                onClick={() => choose(i)}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
